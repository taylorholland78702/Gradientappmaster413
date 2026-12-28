#pragma once
#include <juce_audio_basics/juce_audio_basics.h>
#include <atomic>
#include <vector>

/** Carries the sound from the audio thread to the window as mono 16-bit samples. The audio thread never waits, locks or allocates;
    if nobody is reading, what does not fit is dropped. */
class SoundFeed
{
public:
    void prepare (double sampleRate)
    {
        // The picture needs nothing above 24 kHz, and its bass readings get coarser as the rate goes up.
        const auto every = juce::jmax (1, juce::roundToInt (sampleRate / 48000.0));
        step.store (every);
        rate.store (sampleRate / every);
        held = 0; sum = 0.0f;
    }

    void push (const juce::AudioBuffer<float>& buffer, int channels, int samples) noexcept
    {
        if (! isRead.load() || channels <= 0)
            return;

        const auto every = step.load();
        const auto scope = fifo.write (juce::jmin (fifo.getFreeSpace(), (held + samples) / every));
        int done = 0;
        const auto total = scope.blockSize1 + scope.blockSize2;

        for (int i = 0; i < samples; ++i)
        {
            float mono = 0.0f;
            for (int c = 0; c < channels; ++c)
                mono += buffer.getReadPointer (c)[i];

            sum += mono / (float) channels;
            if (++held < every)
                continue;

            if (done < total)
            {
                const auto at = done < scope.blockSize1 ? scope.startIndex1 + done : scope.startIndex2 + done - scope.blockSize1;
                store[(size_t) at] = (juce::int16) juce::roundToInt (juce::jlimit (-1.0f, 1.0f, sum / (float) every) * 32767.0f);
                ++done;
            }
            held = 0; sum = 0.0f;
        }
    }

    /** Everything that has arrived since the last call, little-endian. */
    void pull (juce::MemoryBlock& out)
    {
        const auto scope = fifo.read (fifo.getNumReady());
        out.setSize ((size_t) (scope.blockSize1 + scope.blockSize2) * 2);
        auto* bytes = static_cast<char*> (out.getData());
        const auto put = [&] (int from, int count)
        {
            for (int i = 0; i < count; ++i)
            {
                const auto v = (juce::uint16) store[(size_t) (from + i)];
                *bytes++ = (char) (v & 0xff);
                *bytes++ = (char) (v >> 8);
            }
        };
        put (scope.startIndex1, scope.blockSize1);
        put (scope.startIndex2, scope.blockSize2);
    }

    void setRead (bool shouldBeRead) noexcept   { isRead.store (shouldBeRead); }
    double getRate() const noexcept             { return rate.load(); }

private:
    static constexpr int size = 1 << 15;
    juce::AbstractFifo fifo { size };
    std::vector<juce::int16> store = std::vector<juce::int16> ((size_t) size);
    std::atomic<bool> isRead { false };
    std::atomic<int> step { 1 };
    std::atomic<double> rate { 48000.0 };
    int held = 0;       // audio thread only
    float sum = 0.0f;   // audio thread only
};
