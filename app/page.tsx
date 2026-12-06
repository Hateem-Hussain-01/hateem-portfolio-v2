"use client";

import { Fragment } from "react";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import {
  Process,
  Projects,
  Services,
  StatsStrip,
  TrustedBy,
} from "@/components/Sections";
import Testimonials from "@/components/Testimonials";
import About from "@/components/About";
import { CtaBanner, Faq, Footer } from "@/components/Closing";
import SectionDivider from "@/components/SectionDivider";
import { useOverrides } from "@/lib/admin-overrides";

const SECTIONS = [
  { id: "hero", node: <Hero /> },
  { id: "trusted", node: <TrustedBy /> },
  { id: "projects", node: <Projects /> },
  { id: "services", node: <Services /> },
  { id: "stats", node: <StatsStrip /> },
  { id: "process", node: <Process /> },
  { id: "about", node: <About /> },
  { id: "testimonials", node: <Testimonials /> },
  { id: "faq", node: <Faq /> },
  { id: "contact", node: <CtaBanner /> },
  { id: "footer", node: <Footer /> },
];

export default function Home() {
  const overrides = useOverrides();
  // A divider is rendered only between sections that are actually visible,
  // so hiding a section in /admin never leaves an orphan divider behind.
  const visible = SECTIONS.filter(
    (s) => !overrides?.hiddenSections.includes(s.id),
  );
  return (
    <main className="min-h-screen bg-[#04060c] text-white">
      <Navbar />
      {visible.map((s, i) => (
        <Fragment key={s.id}>
          {i > 0 && <SectionDivider />}
          {s.node}
        </Fragment>
      ))}
    </main>
  );
}
