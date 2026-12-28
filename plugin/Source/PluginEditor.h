#pragma once
#include <juce_audio_processors/juce_audio_processors.h>
#include <juce_gui_extra/juce_gui_extra.h>
#include "PluginProcessor.h"

/** The window: the web app, served from inside the plugin. src/app/utils/pluginHost.ts is the other end of every event here. */
class WavEditor final : public juce::AudioProcessorEditor,
                        private juce::Timer,
                        private juce::ChangeListener
{
public:
    explicit WavEditor (WavProcessor&);
    ~WavEditor() override;

    void paint (juce::Graphics&) override;
    void resized() override;

private:
    /** Opens anything that is not the app itself in the person's own browser. */
    struct Page final : juce::WebBrowserComponent
    {
        using WebBrowserComponent::WebBrowserComponent;
        bool pageAboutToLoad (const juce::String& url) override;
        void newWindowAttemptingToLoad (const juce::String& url) override;
    };

    std::optional<juce::WebBrowserComponent::Resource> getFile (const juce::String& path);
    juce::WebBrowserComponent::Options makeOptions();
    void timerCallback() override;
    void changeListenerCallback (juce::ChangeBroadcaster*) override;
    void fileStep (const juce::var&);
    void askWhereToSave();
    void turnMacro (const juce::var&);

    WavProcessor& processor;
    juce::MemoryInputStream packed;
    juce::ZipFile web { packed };
    bool isReady = false;
    std::array<bool, WavProcessor::numMacros> turning {};
    juce::MemoryBlock samples;

    std::unique_ptr<juce::TemporaryFile> incoming;
    std::unique_ptr<juce::FileOutputStream> incomingStream;
    juce::String incomingName;
    std::unique_ptr<juce::FileChooser> chooser;

    std::unique_ptr<Page> page;

    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR (WavEditor)
};
