#include "PluginEditor.h"
#include "Store.h"
#include <WavWeb.h>

namespace
{
    juce::String mimeFor (const juce::String& path)
    {
        static const std::pair<const char*, const char*> types[] {
            { "html", "text/html" }, { "js", "text/javascript" }, { "css", "text/css" }, { "json", "application/json" },
            { "webmanifest", "application/manifest+json" }, { "png", "image/png" }, { "webp", "image/webp" }, { "svg", "image/svg+xml" },
            { "ico", "image/x-icon" }, { "woff2", "font/woff2" }, { "wasm", "application/wasm" }, { "txt", "text/plain" }, { "mp4", "video/mp4" } };
        const auto extension = path.fromLastOccurrenceOf (".", false, false).toLowerCase();
        for (const auto& [ending, type] : types)
            if (extension == ending)
                return type;
        return "application/octet-stream";
    }

    bool isWebLink (const juce::String& url)   { return url.startsWith ("https://") || url.startsWith ("http://"); }
}

WavEditor::WavEditor (WavProcessor& p)
    : AudioProcessorEditor (p), processor (p), packed (WavWeb::web_zip, (size_t) WavWeb::web_zipSize, false)
{
    const auto width = processor.width.load(), height = processor.height.load(); // resized() writes over these as soon as limits are set
    setResizable (true, true);
    setResizeLimits (480, 360, 8192, 8192);

    const auto options = makeOptions();
    if (juce::WebBrowserComponent::areOptionsSupported (options))
    {
        page = std::make_unique<Page> (options);
        addAndMakeVisible (*page);
        page->goToURL (juce::WebBrowserComponent::getResourceProviderRoot());
    }

    setSize (width, height);
    processor.feed.setRead (true);
    processor.addChangeListener (this);
    startTimerHz (60);
}

WavEditor::~WavEditor()
{
    stopTimer();
    processor.removeChangeListener (this);
    processor.feed.setRead (false);
    for (int i = 0; i < WavProcessor::numMacros; ++i)
        if (turning[(size_t) i]) // the window was closed with a macro still held
            processor.getMacro (i).endChangeGesture();
}

juce::WebBrowserComponent::Options WavEditor::makeOptions()
{
    using Options = juce::WebBrowserComponent::Options;

    auto* info = new juce::DynamicObject();
    info->setProperty ("name", JucePlugin_Name);
    info->setProperty ("isStandalone", processor.wrapperType == juce::AudioProcessor::wrapperType_Standalone);
    info->setProperty ("look", processor.getLook());

   #if JUCE_WINDOWS
    // Its own folder: a plugin may not be allowed to write beside the music program.
    const auto userData = Store::getFolder().getChildFile ("Web");
   #endif

    return Options{}
       #if JUCE_WINDOWS
        .withBackend (Options::Backend::webview2)
        .withWinWebView2Options (Options::WinWebView2{}.withUserDataFolder (userData).withBackgroundColour (juce::Colours::black).withStatusBarDisabled())
       #endif
        .withKeepPageLoadedWhenBrowserIsHidden()
        .withNativeIntegrationEnabled()
        .withInitialisationData ("wav", juce::var (info))
        .withInitialisationData ("wavStore", Store::read())
        .withEventListener ("wavStore", [] (const auto& v) { Store::write (v["key"].toString(), v["value"]); })
        .withResourceProvider ([this] (const auto& path) { return getFile (path); })
        .withEventListener ("wavReady", [this] (const auto&) { isReady = true; })
        .withEventListener ("wavLook",  [this] (const auto& v) { processor.setLookFromWindow (v["json"].toString(), (bool) v["isEdit"]); })
        .withEventListener ("wavMacro", [this] (const auto& v) { turnMacro (v); })
        .withEventListener ("wavFile",  [this] (const auto& v) { fileStep (v); })
        .withEventListener ("wavCopy",  [] (const auto& v) { juce::SystemClipboard::copyTextToClipboard (v.toString()); })
        .withEventListener ("wavOpen",  [] (const auto& v) { if (isWebLink (v.toString())) juce::URL (v.toString()).launchInDefaultBrowser(); });
}

std::optional<juce::WebBrowserComponent::Resource> WavEditor::getFile (const juce::String& path)
{
    auto name = juce::URL::removeEscapeChars (path.upToFirstOccurrenceOf ("?", false, false)).trimCharactersAtStart ("/");
    if (name.isEmpty())
        name = "index.html";

    auto index = web.getIndexOfFileName (name);
    if (index < 0)
        index = web.getIndexOfFileName ("./" + name);
    if (index < 0)
        return {};

    const std::unique_ptr<juce::InputStream> stream (web.createStreamForEntry (index));
    if (stream == nullptr)
        return {};

    juce::MemoryBlock data;
    stream->readIntoMemoryBlock (data);
    const auto* begin = reinterpret_cast<const std::byte*> (data.getData());
    return juce::WebBrowserComponent::Resource { std::vector<std::byte> (begin, begin + data.getSize()), mimeFor (name) };
}

void WavEditor::timerCallback()
{
    // Read even before the page listens, so it starts with what is playing now.
    processor.feed.pull (samples);
    if (! isReady || page == nullptr)
        return;

    const auto time = processor.getSongTime();
    auto* frame = new juce::DynamicObject();
    frame->setProperty ("pcm", juce::Base64::toBase64 (samples.getData(), samples.getSize()));
    frame->setProperty ("rate", processor.feed.getRate());
    frame->setProperty ("sent", juce::Time::getMillisecondCounterHiRes()); // for a video's sound: tells a pause in the song from a busy page
    frame->setProperty ("peaks", juce::Array<juce::var> { processor.feed.takePeak (0), processor.feed.takePeak (1) });
    frame->setProperty ("bpm", time.bpm);
    frame->setProperty ("playing", time.isPlaying);
    frame->setProperty ("ppq", time.ppq);
    frame->setProperty ("bar", time.bar);
    frame->setProperty ("perBar", time.quartersPerBar);
    juce::Array<juce::var> macros;
    for (int i = 0; i < WavProcessor::numMacros; ++i)
        macros.add ((double) processor.getMacro (i).get());
    frame->setProperty ("macros", macros);
    page->emitEventIfBrowserIsVisible ("wavFrame", juce::var (frame));
}

void WavEditor::turnMacro (const juce::var& v)
{
    const int index = v["index"];
    if (! juce::isPositiveAndBelow (index, WavProcessor::numMacros))
        return;

    auto& macro = processor.getMacro (index);
    const auto step = v["step"].toString();
    if (step == "begin" && ! turning[(size_t) index])
        macro.beginChangeGesture();
    else if (step == "move" && turning[(size_t) index])
        macro.setValueNotifyingHost (juce::jlimit (0.0f, 1.0f, (float) v["value"]));
    else if (step == "end" && turning[(size_t) index])
        macro.endChangeGesture();
    else
        return;
    if (step != "move")
        turning[(size_t) index] = step == "begin";
}

void WavEditor::changeListenerCallback (juce::ChangeBroadcaster*)
{
    if (page != nullptr)
        page->emitEventIfBrowserIsVisible ("wavLook", processor.getLook());
    setSize (processor.width.load(), processor.height.load());
}

// A saved picture or video comes over in pieces and is put together in a temporary file, which then goes where the person says.
void WavEditor::fileStep (const juce::var& v)
{
    const auto step = v["step"].toString();

    if (step == "begin")
    {
        incomingName = juce::File::createLegalFileName (v["name"].toString());
        incoming = std::make_unique<juce::TemporaryFile> (incomingName.fromLastOccurrenceOf (".", true, false));
        incomingStream = incoming->getFile().createOutputStream();
    }
    else if (step == "piece" && incomingStream != nullptr)
    {
        if (! juce::Base64::convertFromBase64 (*incomingStream, v["piece"].toString()))
            incomingStream.reset();
    }
    else if (step == "end")
    {
        const auto isWhole = incomingStream != nullptr && incomingStream->getStatus().wasOk();
        incomingStream.reset(); // finishes writing
        if (isWhole)
            askWhereToSave();
    }
    else if (step == "cancel")
    {
        incomingStream.reset();
        incoming.reset();
    }
}

void WavEditor::askWhereToSave()
{
    const auto folder = juce::File::getSpecialLocation (juce::File::userDesktopDirectory);
    chooser = std::make_unique<juce::FileChooser> ("Save", folder.getChildFile (incomingName));
    // Kept by the callback, so the next export can start while this one is still being asked about.
    chooser->launchAsync (juce::FileBrowserComponent::saveMode | juce::FileBrowserComponent::canSelectFiles | juce::FileBrowserComponent::warnAboutOverwriting,
                          [file = std::shared_ptr<juce::TemporaryFile> (std::move (incoming))] (const juce::FileChooser& c)
                          {
                              const auto to = c.getResult();
                              if (to == juce::File())
                                  return;
                              if (! file->getFile().copyFileTo (to))
                                  juce::AlertWindow::showMessageBoxAsync (juce::MessageBoxIconType::WarningIcon, "Not saved", "The file could not be written there. Try another folder.");
                          });
}

void WavEditor::paint (juce::Graphics& g)
{
    g.fillAll (juce::Colours::black);
    if (page == nullptr)
    {
        g.setColour (juce::Colours::white);
        g.setFont (juce::FontOptions (16.0f));
       #if JUCE_WINDOWS
        const auto message = "WAV needs the Microsoft Edge WebView2 Runtime. Install it from Microsoft's website, then open this window again.";
       #else
        const auto message = "WAV could not open its web view on this computer.";
       #endif
        g.drawFittedText (message,
                          getLocalBounds().reduced (40), juce::Justification::centred, 4);
    }
}

void WavEditor::resized()
{
    if (page != nullptr)
        page->setBounds (getLocalBounds());
    processor.width.store (getWidth());
    processor.height.store (getHeight());
}

bool WavEditor::Page::pageAboutToLoad (const juce::String& url)
{
    if (url.startsWith (getResourceProviderRoot()) || ! isWebLink (url))
        return true;
    juce::URL (url).launchInDefaultBrowser();
    return false;
}

void WavEditor::Page::newWindowAttemptingToLoad (const juce::String& url)
{
    if (isWebLink (url))
        juce::URL (url).launchInDefaultBrowser();
}
