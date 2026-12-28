#pragma once
#include <juce_audio_basics/juce_audio_basics.h>
#include <array>
#include <atomic>
#include <vector>

/** Carries the sound from the audio thread to the window as 16-bit stereo. The audio thread never waits, locks or allocates;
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
        held = 0; sums = {};
    }

    void push (const juce::AudioBuffer<float>& buffer, int channels, int samples) noexcept
    {
        if (! isRead.load() || channels <= 0)
            return;

        const auto every = step.load();
        const auto scope = fifo.write (juce::jmin (fifo.getFreeSpace(), (held + samples) / every));
        const auto total = scope.blockSize1 + scope.blockSize2;
        // A mono track goes to both sides.
        const float* const sides[] { buffer.getReadPointer (0), buffer.getReadPointer (channels > 1 ? 1 : 0) };
        int done = 0;

        for (int i = 0; i < samples; ++i)
        {
            for (size_t side = 0; side < 2; ++side)
                sums[side] += sides[side][i];
            if (++held < every)
                continue;

            if (done < total)
            {
                const auto at = (size_t) (done < scope.blockSize1 ? scope.startIndex1 + done : scope.startIndex2 + done - scope.blockSize1);
                for (size_t side = 0; side < 2; ++side)
                    store[at * 2 + side] = (juce::int16) juce::roundToInt (juce::jlimit (-1.0f, 1.0f, sums[side] / (float) every) * 32767.0f);
                ++done;
            }
            held = 0; sums = {};
        }

        // Measured before anything is thinned out or cut off at full scale, for the meters.
        for (size_t side = 0; side < 2; ++side)
        {
            const auto range = juce::FloatVectorOperations::findMinAndMax (sides[side], samples);
            const auto top = juce::jmax (-range.getStart(), range.getEnd());
            auto known = peaks[side].load();
            while (top > known && ! peaks[side].compare_exchange_weak (known, top)) {}
        }
    }

    /** Everything that has arrived since the last call: left and right in turns, little-endian. */
    void pull (juce::MemoryBlock& out)
    {
        const auto scope = fifo.read (fifo.getNumReady());
        out.setSize ((size_t) (scope.blockSize1 + scope.blockSize2) * 4);
        auto* bytes = static_cast<char*> (out.getData());
        const auto put = [&] (int from, int count)
        {
            for (int i = from * 2; i < (from + count) * 2; ++i)
            {
                const auto v = (juce::uint16) store[(size_t) i];
                *bytes++ = (char) (v & 0xff);
                *bytes++ = (char) (v >> 8);
            }
        };
        put (scope.startIndex1, scope.blockSize1);
        put (scope.startIndex2, scope.blockSize2);
    }

    /** The highest sample of a side since the last call. */
    float takePeak (size_t side) noexcept       { return peaks[side].exchange (0.0f); }

    void setRead (bool shouldBeRead) noexcept   { isRead.store (shouldBeRead); }
    double getRate() const noexcept             { return rate.load(); }

private:
    static constexpr int size = 1 << 15;
    juce::AbstractFifo fifo { size };
    std::vector<juce::int16> store = std::vector<juce::int16> ((size_t) size * 2);
    std::atomic<bool> isRead { false };
    std::atomic<int> step { 1 };
    std::atomic<double> rate { 48000.0 };
    int held = 0;       // audio thread only
    std::array<float, 2> sums {}; // audio thread only
    std::array<std::atomic<float>, 2> peaks {};
};
