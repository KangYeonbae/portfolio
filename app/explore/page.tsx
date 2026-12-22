import type { Metadata } from "next";
import { ProjectExploration } from "@/components/project-exploration";
import Image from "next/image";
import Link from "next/link";
import styles from "@/components/experience.module.css";
import { projectNarratives } from "@/data/project-narratives";
import { projects } from "@/data/projects";

export const metadata: Metadata = {
  title: "프로젝트 탐험 — 강연배",
  description: "강연배의 대표 프로젝트를 둘러보는 스크롤 탐험.",
};

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ scene?: string | string[] }>;
}) {
  const { scene: requestedScene } = await searchParams;
  const scene = requestedScene === "museum" ? "museum" : "modern";
  const stories = projects.flatMap(({ id, title }) => {
    const scenario = projectNarratives[id]?.scenario;
    return scenario ? [{ id, title, scenario }] : [];
  });

  return (
    <ProjectExploration key={scene} scene={scene}>
      {scene === "modern" && stories.length > 0 && (
        <section id="project-stories" className={styles.projectStories} aria-labelledby="project-stories-title">
          <h2 id="project-stories-title">프로젝트 스토리</h2>
          <ul className={styles.projectStoryList}>
            {stories.map(({ id, title, scenario }) => (
              <li key={id}>
                <Link href={`/projects/${id}#${id === "student-spaceplace" ? "saturday-room" : "user-story"}`} prefetch={false}>
                  <h3>{title}</h3>
                  <div className={styles.projectStoryScene}>
                    <Image
                      src={`/project-media/story-${id}.webp`}
                      alt=""
                      fill
                      sizes="(max-width: 700px) 84vw, (max-width: 1100px) 42vw, 28vw"
                    />
                  </div>
                  <div className={styles.projectStoryDialogue}>
                    <p><strong>친구</strong>{scenario.dialogue[0]}</p>
                    <p><strong>나</strong>{scenario.dialogue[1]}</p>
                  </div>
                  <p>{scenario.outcome}</p>
                  <span>{id === "student-spaceplace" ? "토요일 모임방 찾기" : "스토리 읽기"} <span aria-hidden="true">↗</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </ProjectExploration>
  );
}
