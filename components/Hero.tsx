"use client";

import Image from "next/image";
import { heroChips, profile } from "@/data/content";
import { isHidden, useOverrides } from "@/lib/admin-overrides";

export default function Hero() {
  const overrides = useOverrides();
  if (isHidden(overrides, "hero")) return null;
  const heading = overrides?.heroHeading ?? "Digital Experiences.";
  const intro =
    overrides?.heroIntro ??
    "Software Engineer and Co-Founder & COO of CodeBettle. I build full-stack products and machine-learning systems — and teach Python to 2,500+ learners.";
  return (
    <section id="top" className="relative overflow-hidden pt-36 pb-16 md:pt-44 md:pb-20">
      {/* blue ambient glows */}
      <div className="pointer-events-none absolute -top-32 right-[-10%] h-[480px] w-[480px] rounded-full bg-[#1d4ed8]/25 blur-[120px]" />
      <div className="pointer-events-none absolute top-1/2 left-[-15%] h-[380px] w-[380px] rounded-full bg-[#2563eb]/10 blur-[110px]" />

      <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-6 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <p className="text-lg text-[#c3cede] md:text-xl">
            Hi, I&apos;m {profile.shortName}, building
          </p>
          <h1 className="mt-1 text-5xl leading-[1.05] font-extrabold italic md:text-6xl">
            {heading}
          </h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-[#8b98ad] md:text-lg">
            {intro}
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <a
              href="#projects"
              className="rounded-full bg-[#2563eb] px-7 py-3.5 text-sm font-semibold text-white shadow-[0_0_28px_rgba(37,99,235,0.55)] transition hover:bg-[#1d4fd7]"
            >
              View Projects
            </a>
            <a
              href={`mailto:${profile.email}?subject=Book a call — Hateem Portfolio`}
              className="rounded-full border border-white/15 bg-white/5 px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Book a Call
            </a>
          </div>
        </div>

        {/* tall full-standing photo card + floating stat chips.
            Frame is aspect-[3/4] to match the 1200x1600 photo exactly, so the
            full body (head to toe) shows with no crop. Chips sit at the
            frame's sides at mid-height — clear of the face (top) and feet
            (bottom) — mostly outside the frame on desktop. */}
        <div className="relative mx-auto w-full max-w-[420px]">
          <div className="absolute inset-0 rounded-[20px] bg-[radial-gradient(ellipse_at_50%_40%,rgba(37,99,235,0.55),rgba(37,99,235,0.12)_55%,transparent_75%)]" />
          <div className="relative aspect-[3/4] overflow-hidden rounded-[20px] border border-[rgba(96,140,255,0.25)] shadow-[0_0_80px_rgba(37,99,235,0.35)]">
            <Image
              src="/img/hateem-full-standing.jpg"
              alt="Muhammad Hateem Hussain — full standing portrait"
              fill
              priority
              className="object-cover object-center"
            />
          </div>
          <div className="mt-5 text-center">
            <p className="text-lg font-extrabold tracking-wide text-white">
              MUHAMMAD HATEEM HUSSAIN
            </p>
            <p className="mt-1 text-sm text-[#8b98ad]">
              Software Engineer · Co-Founder &amp; COO, CodeBettle
            </p>
          </div>

          {heroChips.map((chip, i) => (
            <div
              key={chip.label}
              style={{ animationDelay: `${i * 0.9}s` }}
              className={[
                "animate-float-soft absolute rounded-2xl border border-white/10 bg-[#0a1122]/85 px-3 py-2 shadow-[0_8px_30px_rgba(0,0,0,0.5)] backdrop-blur-md sm:px-4 sm:py-3",
                i === 0 && "top-[24%] left-[-3%] md:left-[-13%]",
                i === 1 && "top-[28%] right-[-3%] md:right-[-13%]",
                i === 2 && "top-[60%] left-[-3%] md:left-[-13%]",
                i === 3 && "top-[64%] right-[-3%] md:right-[-13%]",
              ].join(" ")}
            >
              <div className="text-base font-extrabold text-white sm:text-xl">{chip.value}</div>
              <div className="text-[10px] text-[#8b98ad] sm:text-[11px]">{chip.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
