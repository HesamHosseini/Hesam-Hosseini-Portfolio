"use client";

import { cn } from "@/lib/utils";
import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";

type Lang = "en" | "fa";
type CategoryKey = "ai" | "languages" | "tools" | "design";
type BandKey = "core" | "strong" | "working" | "exploring";

interface Skill {
    id: string;
    skill: string;
    level: number;
    category: string;
    icon: string;
    description: string;
}

interface Band {
    label: string;
    blurb: string;
}

interface SkillsSectionProps {
    dict: {
        title: string;
        categories: Record<CategoryKey, string>;
        data: Skill[];
        ui: {
            hint: string;
            scaleLabel: string;
            bands: Record<BandKey, Band>;
        };
    };
    lang: Lang;
}

const CATEGORY_ORDER: CategoryKey[] = ["ai", "languages", "tools", "design"];
const BAND_ORDER: BandKey[] = ["core", "strong", "working", "exploring"];

/**
 * Bar length carries the underlying rating; the band is what we actually
 * assert. Deliberately no percentage is ever printed — "95%" invites
 * "95% of what?", which has no honest answer.
 */
function bandFor(level: number): BandKey {
    if (level >= 90) return "core";
    if (level >= 80) return "strong";
    if (level >= 70) return "working";
    return "exploring";
}

const rowVariants = {
    hidden: { opacity: 0, y: 8 },
    // Stagger is capped so the last row of a long group is not still waiting
    // once it is already on screen.
    visible: (i: number) => ({
        opacity: 1,
        y: 0,
        transition: { delay: Math.min(i, 8) * 0.04, duration: 0.35 },
    }),
};

export function SkillsSection({ dict, lang }: SkillsSectionProps) {
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const reduceMotion = useReducedMotion();

    // Escape clears the selection, matching the click-again affordance.
    useEffect(() => {
        if (!selectedId) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") setSelectedId(null);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [selectedId]);

    const numberFormat = useMemo(() => new Intl.NumberFormat(lang === "fa" ? "fa-IR" : "en-US"), [lang]);

    // One source of truth: every row comes from dict.data, so a skill's
    // category, name and bar can never disagree with each other.
    const groups = useMemo(
        () =>
            CATEGORY_ORDER.map((key) => ({
                key,
                label: dict.categories[key],
                skills: dict.data
                    .filter((s) => s.category === key)
                    .sort((a, b) => b.level - a.level || a.skill.localeCompare(b.skill, lang)),
            })).filter((g) => g.skills.length > 0),
        [dict.categories, dict.data, lang]
    );

    return (
        <section id="skills" className="container py-16 md:py-24 lg:py-32">
            <h2 className="text-3xl font-bold text-center mb-4 md:text-4xl lg:text-5xl">{dict.title}</h2>

            <p className="text-center text-sm text-muted-foreground mb-6">{dict.ui.hint}</p>

            {/* Printed rubric. Without this the bands are just adjectives. */}
            <ul className="flex flex-wrap justify-center gap-2 mb-12" aria-label={dict.ui.scaleLabel}>
                {BAND_ORDER.map((band, i) => (
                    <li
                        key={band}
                        className="flex items-center gap-2 rounded-full border border-border bg-muted/40 px-3 py-1 text-xs text-muted-foreground"
                    >
                        <span
                            aria-hidden="true"
                            className="h-1.5 w-6 rounded-full bg-chart-accent"
                            style={{ opacity: 1 - i * 0.22 }}
                        />
                        {dict.ui.bands[band].label}
                    </li>
                ))}
            </ul>

            <div className="mx-auto max-w-6xl space-y-12">
                {groups.map((group) => (
                    <div key={group.key}>
                        <h3 className="mb-5 flex items-baseline gap-3 text-start text-lg font-semibold">
                            {group.label}
                            <span className="text-sm font-normal text-muted-foreground">
                                {numberFormat.format(group.skills.length)}
                            </span>
                        </h3>

                        <div className="grid gap-x-10 gap-y-1 lg:grid-cols-2">
                            {group.skills.map((skill, index) => {
                                const band = bandFor(skill.level);
                                const isSelected = selectedId === skill.id;

                                return (
                                    <motion.div
                                        key={skill.id}
                                        custom={index}
                                        variants={rowVariants}
                                        initial={reduceMotion ? false : "hidden"}
                                        whileInView="visible"
                                        viewport={{ once: true, amount: 0.4 }}
                                    >
                                        <button
                                            type="button"
                                            aria-pressed={isSelected}
                                            onClick={() => setSelectedId(isSelected ? null : skill.id)}
                                            className={cn(
                                                "group grid w-full grid-cols-[1.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-1 rounded-md px-2 py-2 text-start transition-colors",
                                                // The band column is a FIXED width, not `auto`: an auto column
                                                // makes the track width depend on the label text, so two equal
                                                // ratings would render as visibly different bar lengths.
                                                "sm:grid-cols-[1.5rem_minmax(0,11.5rem)_minmax(3rem,1fr)_7.5rem]",
                                                "hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                                                isSelected && "bg-muted/60"
                                            )}
                                        >
                                            <span aria-hidden="true" className="text-base leading-none">
                                                {skill.icon}
                                            </span>

                                            <span className="truncate text-sm font-medium text-foreground">
                                                <bdi>{skill.skill}</bdi>
                                            </span>

                                            {/* Width, not transform: a scaleX(0) fill has zero visual area,
                                                which makes viewport-triggered animation unreliable and leaves
                                                bars stuck empty. Width also renders correctly before hydration
                                                and flips to the right edge under dir="rtl" on its own. */}
                                            <span
                                                aria-hidden="true"
                                                className="col-span-2 h-1.5 w-full overflow-hidden rounded-full bg-chart-track sm:col-span-1"
                                            >
                                                <span
                                                    className="block h-full rounded-full bg-chart-accent"
                                                    style={{ width: `${skill.level}%` }}
                                                />
                                            </span>

                                            <span className="col-span-2 text-xs text-muted-foreground sm:col-span-1 sm:text-end">
                                                {dict.ui.bands[band].label}
                                            </span>
                                        </button>

                                        {isSelected && (
                                            <motion.p
                                                initial={reduceMotion ? false : { opacity: 0, height: 0 }}
                                                animate={{ opacity: 1, height: "auto" }}
                                                aria-live="polite"
                                                className="overflow-hidden px-2 pb-3 text-start text-xs leading-relaxed text-muted-foreground"
                                            >
                                                {skill.description}
                                                <span className="mt-1 block text-foreground/70">{dict.ui.bands[band].blurb}</span>
                                            </motion.p>
                                        )}
                                    </motion.div>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
}
