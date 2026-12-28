#include "PluginProcessor.h"
#include "PluginEditor.h"

// The desktop app only listens. Playing its input back through the speakers would feed it into the microphone again.
juce::AudioProcessor::BusesProperties WavProcessor::makeBuses()
{
    const auto listening = BusesProperties().withInput ("Input", juce::AudioChannelSet::stereo(), true);
    return juce::PluginHostType::getPluginLoadedAs() == wrapperType_Standalone
             ? listening
             : listening.withOutput ("Output", juce::AudioChannelSet::stereo(), true);
}

WavProcessor::WavProcessor() : AudioProcessor (makeBuses())
{
    for (int i = 0; i < numMacros; ++i)
    {
        const auto number = juce::String (i + 1);
        addParameter (macros[(size_t) i] = new juce::AudioParameterFloat (juce::ParameterID { "macro" + number, 1 }, "Macro " + number,
            juce::NormalisableRange<float> { 0.0f, 1.0f }, 0.0f, juce::AudioParameterFloatAttributes()
                .withLabel ("%")
                .withStringFromValueFunction ([] (float v, int) { return juce::String (juce::roundToInt (v * 100.0f)); })
                .withValueFromStringFunction ([] (const juce::String& text) { return text.getFloatValue() / 100.0f; })));
    }
}

bool WavProcessor::isBusesLayoutSupported (const BusesLayout& layouts) const
{
    const auto in = layouts.getMainInputChannelSet(), out = layouts.getMainOutputChannelSet();
    if (wrapperType == wrapperType_Standalone)
        return out.isDisabled() && (in == juce::AudioChannelSet::mono() || in == juce::AudioChannelSet::stereo());
    return in == out && (out == juce::AudioChannelSet::mono() || out == juce::AudioChannelSet::stereo());
}

void WavProcessor::processBlock (juce::AudioBuffer<float>& buffer, juce::MidiBuffer&)
{
    feed.push (buffer, juce::jmin (getMainBusNumInputChannels(), buffer.getNumChannels()), buffer.getNumSamples());
    if (wrapperType == wrapperType_Standalone)
        buffer.clear(); // it may share its memory with the speakers

    bool playing = false;
    if (auto* songPosition = getPlayHead())
        if (const auto position = songPosition->getPosition())
        {
            playing = position->getIsPlaying();
            bpm.store (position->getBpm().orFallback (0.0));
            ppq.store (position->getPpqPosition().orFallback (0.0));
            const auto signature = position->getTimeSignature().orFallback (juce::AudioPlayHead::TimeSignature {});
            const auto perBar = signature.denominator > 0 ? signature.numerator * 4.0 / signature.denominator : 4.0;
            quartersPerBar.store (perBar);
            // Some programs do not say where the bar began: count bars from the start of the song.
            bar.store (position->getPpqPositionOfLastBarStart().orFallback (perBar > 0.0 ? std::floor (ppq.load() / perBar) * perBar : 0.0));
        }
    isPlaying.store (playing);
}

WavProcessor::SongTime WavProcessor::getSongTime() const noexcept
{
    return { bpm.load(), ppq.load(), bar.load(), quartersPerBar.load(), isPlaying.load() };
}

juce::String WavProcessor::getLook() const
{
    const juce::ScopedLock sl (lookLock);
    return look;
}

void WavProcessor::setLookFromWindow (const juce::String& json, bool isEdit)
{
    {
        const juce::ScopedLock sl (lookLock);
        look = json;
    }
    if (isEdit)
        updateHostDisplay (ChangeDetails().withNonParameterStateChanged (true));
}

void WavProcessor::getStateInformation (juce::MemoryBlock& destination)
{
    juce::XmlElement xml ("WAV");
    xml.setAttribute ("version", 1);
    xml.setAttribute ("width", width.load());
    xml.setAttribute ("height", height.load());
    for (int i = 0; i < numMacros; ++i)
        xml.setAttribute (macros[(size_t) i]->getParameterID(), (double) macros[(size_t) i]->get());
    xml.setAttribute ("look", getLook());
    copyXmlToBinary (xml, destination);
}

void WavProcessor::setStateInformation (const void* data, int size)
{
    const auto xml = getXmlFromBinary (data, size);
    if (xml == nullptr || ! xml->hasTagName ("WAV"))
        return;

    width.store (juce::jlimit (480, 8192, xml->getIntAttribute ("width", width.load())));
    height.store (juce::jlimit (360, 8192, xml->getIntAttribute ("height", height.load())));
    {
        const juce::ScopedLock sl (lookLock);
        look = xml->getStringAttribute ("look");
    }
    for (auto* macro : macros)
        *macro = (float) xml->getDoubleAttribute (macro->getParameterID(), 0.0);
    sendChangeMessage(); // the window, if it is open, shows it
}

juce::AudioProcessorEditor* WavProcessor::createEditor()   { return new WavEditor (*this); }

juce::AudioProcessor* JUCE_CALLTYPE createPluginFilter()   { return new WavProcessor(); }
