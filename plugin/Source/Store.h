#pragma once
#include <juce_core/juce_core.h>

/** Saved presets, shows and settings, in one file that every music program and the desktop app share. */
namespace Store
{
    inline juce::File getFolder()
    {
        auto base = juce::File::getSpecialLocation (juce::File::userApplicationDataDirectory);
       #if JUCE_MAC
        base = base.getChildFile ("Application Support");
       #endif
        return base.getChildFile ("WAV Visuals");
    }

    inline juce::File getFile()   { return getFolder().getChildFile ("store.json"); }

    inline juce::String read()    { return getFile().loadFileAsString(); }

    /** Changes one entry and leaves the rest, which another window may have changed since. A void value removes it. */
    inline void write (const juce::String& key, const juce::var& value)
    {
        juce::InterProcessLock lock ("wav-visuals-store");
        const juce::InterProcessLock::ScopedLockType held (lock);
        if (key.isEmpty() || ! held.isLocked())
            return;

        const auto text = read();
        auto all = juce::JSON::parse (text);
        if (! all.isObject())
        {
            if (text.isNotEmpty()) // damaged: put it aside rather than write over it
                getFile().copyFileTo (getFolder().getNonexistentChildFile ("store-damaged", ".json"));
            all = juce::var (new juce::DynamicObject());
        }
        if (value.isVoid() || value.isUndefined())
            all.getDynamicObject()->removeProperty (key);
        else
            all.getDynamicObject()->setProperty (key, value);

        getFolder().createDirectory();
        getFile().replaceWithText (juce::JSON::toString (all, true)); // written beside it, then swapped in
    }
}
