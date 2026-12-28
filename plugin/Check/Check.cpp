// Usage: WavCheck <plugin.vst3> [seconds to keep the window open] [song file]
// With a song file, it is opened at the start if it exists, and saved at the end.
// Loads the plugin as a music program would, plays it a 128 BPM beat, opens its window, saves the song, loads it into a second copy
// and says what it found. Exits with 1 if anything is wrong.
#include <juce_audio_processors/juce_audio_processors.h>
#include <juce_gui_basics/juce_gui_basics.h>
#include <cstdio>

namespace
{
    constexpr double sampleRate = 48000.0, tempo = 128.0;
    constexpr int blockSize = 512;

    struct Song final : juce::AudioPlayHead
    {
        juce::int64 sample = 0;
        juce::Optional<PositionInfo> getPosition() const override
        {
            const auto quarter = (double) sample / sampleRate * tempo / 60.0;
            PositionInfo p;
            p.setIsPlaying (true);
            p.setBpm (tempo);
            p.setTimeInSamples (sample);
            p.setTimeSignature (TimeSignature { 4, 4 });
            p.setPpqPosition (quarter);
            p.setPpqPositionOfLastBarStart (std::floor (quarter / 4.0) * 4.0);
            return p;
        }
    };

    struct Holder final : juce::DocumentWindow
    {
        explicit Holder (juce::AudioProcessorEditor* editor) : DocumentWindow ("Check", juce::Colours::black, 0)
        {
            setUsingNativeTitleBar (true);
            setContentOwned (editor, true);
            setTopLeftPosition (0, 0);
            setVisible (true);
        }
    };
}

class CheckApp final : public juce::JUCEApplication, private juce::Timer, private juce::AudioProcessorParameter::Listener
{
public:
    const juce::String getApplicationName() override      { return "WavCheck"; }
    const juce::String getApplicationVersion() override   { return "1"; }

    void initialise (const juce::String&) override
    {
        const auto args = getCommandLineParameterArray();
        if (args.isEmpty()) { say (false, "a plugin to check was given"); quit(); return; }
        const auto seconds = args.size() > 1 ? args[1].getIntValue() : 10;

        juce::OwnedArray<juce::PluginDescription> found;
        format.findAllTypesForFile (found, args[0]);
        say (! found.isEmpty(), "the plugin can be read");
        if (found.isEmpty()) { quit(); return; }
        description = *found[0];

        first = open();
        if (first == nullptr) { quit(); return; }
        if (args.size() > 2)
            songFile = juce::File::getCurrentWorkingDirectory().getChildFile (args[2]);
        juce::MemoryBlock opened;
        if (songFile.existsAsFile() && songFile.loadFileAsData (opened))
            first->setStateInformation (opened.getData(), (int) opened.getSize());
        macro = findMacro (*first, 1);
        say (macro != nullptr && findMacro (*first, 8) != nullptr, "it lists eight macros to automate");
        turned = findMacro (*first, 2);
        if (turned != nullptr)
            turned->addListener (this);
        window = std::make_unique<Holder> (first->createEditorAndMakeActive());
        endsAt = juce::Time::getMillisecondCounter() + (juce::uint32) seconds * 1000;
        startedAt = juce::Time::getMillisecondCounterHiRes();
        startTimer (10);
    }

    void shutdown() override
    {
        stopTimer();
        window.reset();
        if (turned != nullptr)
            turned->removeListener (this);
        first.reset();
        setApplicationReturnValue (failures > 0 ? 1 : 0);
    }

private:
    void say (bool isGood, const juce::String& what)
    {
        failures += isGood ? 0 : 1;
        std::printf ("%s  %s\n", isGood ? "ok  " : "FAIL", what.toRawUTF8());
        std::fflush (stdout);
    }

    std::unique_ptr<juce::AudioPluginInstance> open()
    {
        juce::String error;
        auto plugin = format.createInstanceFromDescription (description, sampleRate, blockSize, error);
        say (plugin != nullptr, "the plugin opens " + error);
        if (plugin != nullptr)
        {
            plugin->setPlayHead (&song);
            plugin->prepareToPlay (sampleRate, blockSize);
        }
        return plugin;
    }

    static juce::AudioProcessorParameter* findMacro (juce::AudioProcessor& plugin, int number)
    {
        for (auto* p : plugin.getParameters())
            if (p->getName (64) == "Macro " + juce::String (number))
                return p;
        return nullptr;
    }

    // Macro 2 is left for turning in the window by hand.
    void parameterValueChanged (int, float) override            {}
    void parameterGestureChanged (int, bool isStarting) override { gestures += isStarting ? 1 : 0; }

    /** A thump on each beat and a tick between them. */
    float sampleAt (juce::int64 n) const
    {
        const auto beat = (double) n / sampleRate * tempo / 60.0, into = (beat - std::floor (beat)) * 60.0 / tempo, half = std::fmod (into + 30.0 / tempo, 60.0 / tempo);
        return (float) (0.8 * std::exp (-into * 14.0) * std::sin (juce::MathConstants<double>::twoPi * 55.0 * into)
                      + 0.15 * std::exp (-half * 60.0) * std::sin (juce::MathConstants<double>::twoPi * 6000.0 * half));
    }

    void timerCallback() override
    {
        const auto due = (juce::int64) ((juce::Time::getMillisecondCounterHiRes() - startedAt) * sampleRate / 1000.0);
        while (song.sample < due)
        {
            juce::AudioBuffer<float> sound (2, blockSize);
            for (int i = 0; i < blockSize; ++i)
                for (int c = 0; c < 2; ++c)
                    sound.setSample (c, i, sampleAt (song.sample + i) * (c == 0 ? 1.0f : 0.5f));
            const juce::AudioBuffer<float> before (sound);
            juce::MidiBuffer midi;
            first->processBlock (sound, midi);
            for (int c = 0; c < 2; ++c)
                for (int i = 0; i < blockSize; ++i)
                    isUntouched = isUntouched && juce::exactlyEqual (before.getSample (c, i), sound.getSample (c, i));
            song.sample += blockSize;
            if (macro != nullptr) // a curve on the timeline: up and down once every two bars
                macro->setValue ((float) (0.5 - 0.5 * std::cos (juce::MathConstants<double>::twoPi * (double) song.sample / sampleRate * tempo / 480.0)));
        }
        if (juce::Time::getMillisecondCounter() >= endsAt)
        {
            stopTimer();
            finish();
        }
    }

    void finish()
    {
        say (isUntouched, "the sound comes out exactly as it went in (" + juce::String (song.sample) + " samples)");
        juce::MemoryBlock saved, savedAgain;
        juce::AudioBuffer<float> silence (2, blockSize);
        silence.clear();
        juce::MidiBuffer noMidi;
        first->processBlock (silence, noMidi); // hands over the last place on the curve
        first->getStateInformation (saved);
        // The look is long. With no window, or a page that never started, there is none.
        say (saved.getSize() > 2000, "the look on screen is saved with the song (" + juce::String (saved.getSize()) + " bytes)");
        window.reset();
        std::printf ("      Macro 2 was turned by hand %d times and is at %.2f\n", gestures.load(), turned != nullptr ? (double) turned->getValue() : 0.0);
        if (songFile != juce::File())
            say (songFile.replaceWithData (saved.getData(), saved.getSize()), "the song is written to a file");

        if (auto second = open())
        {
            second->setStateInformation (saved.getData(), (int) saved.getSize());
            second->getStateInformation (savedAgain);
            say (saved == savedAgain, "a second copy opens the same song");
            auto* same = findMacro (*second, 1);
            say (same != nullptr && macro != nullptr && std::abs (same->getValue() - macro->getValue()) < 0.001f, "its macros are where they were ("
                 + juce::String (macro != nullptr ? macro->getValue() : -1.0f, 3) + ", " + juce::String (same != nullptr ? same->getValue() : -1.0f, 3) + ")");
        }
        first->getStateInformation (savedAgain);
        say (saved == savedAgain, "closing the window keeps the look");
        quit();
    }

    juce::VST3PluginFormat format;
    juce::PluginDescription description;
    Song song;
    std::unique_ptr<juce::AudioPluginInstance> first;
    std::unique_ptr<Holder> window;
    juce::File songFile;
    juce::uint32 endsAt = 0;
    double startedAt = 0.0;
    bool isUntouched = true;
    int failures = 0;
    juce::AudioProcessorParameter* macro = nullptr;
    juce::AudioProcessorParameter* turned = nullptr;
    std::atomic<int> gestures { 0 };
};

START_JUCE_APPLICATION (CheckApp)
