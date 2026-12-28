#pragma once
#include <juce_audio_processors/juce_audio_processors.h>
#include "SoundFeed.h"

/** Lets the sound through untouched, passes a copy to the window, and keeps the look that is saved with the song. */
class WavProcessor final : public juce::AudioProcessor,
                           public juce::ChangeBroadcaster
{
public:
    WavProcessor();

    void prepareToPlay (double sampleRate, int) override   { feed.prepare (sampleRate); }
    void releaseResources() override                       {}
    bool isBusesLayoutSupported (const BusesLayout&) const override;
    void processBlock (juce::AudioBuffer<float>&, juce::MidiBuffer&) override;
    using AudioProcessor::processBlock;

    juce::AudioProcessorEditor* createEditor() override;
    bool hasEditor() const override                        { return true; }

    const juce::String getName() const override            { return JucePlugin_Name; }
    bool acceptsMidi() const override                      { return false; }
    bool producesMidi() const override                     { return false; }
    double getTailLengthSeconds() const override           { return 0.0; }
    int getNumPrograms() override                          { return 1; }
    int getCurrentProgram() override                       { return 0; }
    void setCurrentProgram (int) override                  {}
    const juce::String getProgramName (int) override       { return {}; }
    void changeProgramName (int, const juce::String&) override {}

    void getStateInformation (juce::MemoryBlock&) override;
    void setStateInformation (const void*, int) override;

    /** The look, as the web app's own JSON. */
    juce::String getLook() const;
    void setLookFromWindow (const juce::String& json, bool isEdit);

    struct SongTime { double bpm = 0.0, ppq = 0.0, bar = 0.0, quartersPerBar = 4.0; bool isPlaying = false; };
    SongTime getSongTime() const noexcept;

    /** The knobs a music program can automate. Their ids and order are saved in songs: never change them after release. */
    static constexpr int numMacros = 8;
    juce::AudioParameterFloat& getMacro (int index) const noexcept   { return *macros[(size_t) index]; }

    SoundFeed feed;
    /** The window's size, kept while it is closed and with the song. */
    std::atomic<int> width { 1180 }, height { 760 };

private:
    std::array<juce::AudioParameterFloat*, numMacros> macros {};
    static BusesProperties makeBuses();

    juce::String look;
    juce::CriticalSection lookLock;
    std::atomic<double> bpm { 0.0 }, ppq { 0.0 }, bar { 0.0 }, quartersPerBar { 4.0 };
    std::atomic<bool> isPlaying { false };

    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR (WavProcessor)
};
