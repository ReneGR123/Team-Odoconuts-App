import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import "./LoginCarousel.css";
import slapVideo1 from "../../assets/slap-video1.MP4";
import slapVideo2 from "../../assets/slap-video2.MP4";
import slapVideo3 from "../../assets/slap-video3.MP4";

// The slides, in order. To add the third one later, import it above and add a line here:
//   { type: "image", src: slapImage3, alt: "..." }
// type is "video" or "image".
const SLIDES = [
    { type: "video", src: slapVideo1, alt: "Rate your favorites with slaps" },
    { type: "video", src: slapVideo2, alt: "Explore SLO" },
    { type: "video", src: slapVideo3, alt: "Earn your spot in the Hall of Fame" },

];

// how long to stay on a video's last frame before moving on
const HOLD_AFTER_VIDEO_MS = 1500;
// how long to show an image slide
const IMAGE_MS = 4000;
// how long the pan from one slide to the next takes
const PAN_MS = 600;

const count = SLIDES.length;
const canLoop = count > 1;

// To loop forever in one direction, the track gets a copy of the LAST slide at
// the very start and a copy of the FIRST slide at the very end:
//   [copy of last] [slide 1] [slide 2] ... [slide N] [copy of first]
// Going "next" from slide N pans onto the copy of slide 1, then quietly jumps
// to the real slide 1 with no animation, so it looks like one endless loop.
const TRACK = canLoop
    ? [
          { ...SLIDES[count - 1], key: "copy-of-last" },
          ...SLIDES.map((slide, i) => ({ ...slide, key: `slide-${i}` })),
          { ...SLIDES[0], key: "copy-of-first" },
      ]
    : SLIDES.map((slide, i) => ({ ...slide, key: `slide-${i}` }));

// track position of a real slide (skips the copy at the start)
const FIRST_REAL = canLoop ? 1 : 0;

export function LoginCarousel() {
    // which spot in TRACK is showing (copies included)
    const [position, setPosition] = useState(FIRST_REAL);
    // false only for the instant jump off a copy, so that jump isn't animated
    const [animate, setAnimate] = useState(true);
    // true while a pan is happening, so fast clicks can't skip past the copies
    const [isPanning, setIsPanning] = useState(false);
    // true once the current slide's video has finished playing
    const [videoDone, setVideoDone] = useState(false);
    const videoRefs = useRef([]);

    // which real slide this is (0, 1, 2...), for the dots
    const realIndex = (position - FIRST_REAL + count) % count;
    const current = SLIDES[realIndex];

    function panTo(newPosition) {
        if (isPanning || newPosition === position) return;
        setAnimate(true);
        setIsPanning(true);
        setVideoDone(false);
        setPosition(newPosition);
    }

    // once a pan finishes: if it landed on a copy, jump to the real slide
    useEffect(() => {
        if (!isPanning) return;

        const timer = setTimeout(() => {
            if (canLoop && position === count + 1) {
                setAnimate(false);
                setPosition(FIRST_REAL); // copy of first -> real first
            } else if (canLoop && position === 0) {
                setAnimate(false);
                setPosition(count); // copy of last -> real last
            }
            setIsPanning(false);
        }, PAN_MS);

        return () => clearTimeout(timer);
    }, [isPanning, position]);

    // play the current slide's video from the start and pause the rest.
    // copies never play; the real slide starts once the jump is done
    useEffect(() => {
        videoRefs.current.forEach((video, i) => {
            if (!video) return;

            const isCopy = canLoop && (i === 0 || i === count + 1);

            if (i === position && !isCopy) {
                video.currentTime = 0;
                // if the browser blocks it from playing, don't get stuck on this slide
                video.play().catch(() => setVideoDone(true));
            } else {
                video.pause();
            }
        });
    }, [position]);

    // move on by itself: after an image's time is up,
    // or a moment after a video finishes
    useEffect(() => {
        if (!canLoop || isPanning) return;

        const isVideo = current.type === "video";
        if (isVideo && !videoDone) return; // still playing

        const timer = setTimeout(() => {
            setAnimate(true);
            setIsPanning(true);
            setVideoDone(false);
            setPosition((p) => p + 1);
        }, isVideo ? HOLD_AFTER_VIDEO_MS : IMAGE_MS);

        // clicking an arrow or dot cancels the countdown
        return () => clearTimeout(timer);
    }, [position, videoDone, isPanning, current.type]);

    return (
        <section className="login-carousel" aria-label="SLAP features">
            {/* all slides sit side by side, and the track slides left to show the current one */}
            <div
                className="carousel-track"
                style={{
                    transform: `translateX(-${position * 100}%)`,
                    transition: animate ? `transform ${PAN_MS}ms ease` : "none",
                }}
            >
                {TRACK.map((slide, i) => (
                    <div
                        key={slide.key}
                        className="carousel-slide"
                        aria-hidden={i !== position}
                    >
                        {slide.type === "video" ? (
                            <video
                                ref={(el) => {
                                    videoRefs.current[i] = el;
                                }}
                                src={slide.src}
                                aria-label={slide.alt}
                                muted
                                playsInline
                                preload="auto"
                                onEnded={() => {
                                    if (i === position) setVideoDone(true);
                                }}
                            />
                        ) : (
                            <img src={slide.src} alt={slide.alt} />
                        )}
                    </div>
                ))}
            </div>

            {canLoop && (
                <>
                    <button
                        type="button"
                        className="carousel-arrow carousel-arrow-left"
                        aria-label="Previous slide"
                        onClick={() => panTo(position - 1)}
                    >
                        <ChevronLeft />
                    </button>
                    <button
                        type="button"
                        className="carousel-arrow carousel-arrow-right"
                        aria-label="Next slide"
                        onClick={() => panTo(position + 1)}
                    >
                        <ChevronRight />
                    </button>

                    <div className="carousel-dots">
                        {SLIDES.map((slide, i) => (
                            <button
                                key={slide.src}
                                type="button"
                                className={`carousel-dot ${i === realIndex ? "active" : ""}`}
                                aria-label={`Go to slide ${i + 1}`}
                                aria-current={i === realIndex}
                                onClick={() => panTo(i + FIRST_REAL)}
                            />
                        ))}
                    </div>
                </>
            )}
        </section>
    );
}

export default LoginCarousel;