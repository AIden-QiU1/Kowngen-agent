import { ConceptVideo } from "./ConceptVideo";
import type { ConceptVideo as ConceptVideoType } from "../sections/types";

interface ConceptVideoListProps {
  concepts: ConceptVideoType[];
}

export function ConceptVideoList({ concepts }: ConceptVideoListProps) {
  if (!concepts || concepts.length === 0) {
    return null;
  }

  return (
    <div className="w-full mb-8">
      {/* 标题 */}
      <div className="mb-4">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          🎬 核心概念动画
        </h2>
        <p className="text-sm text-gray-600">
          观看以下动画视频，帮助你快速理解本章节的核心概念
        </p>
      </div>

      {/* 视频网格 */}
      <div className={`grid gap-4 ${concepts.length === 1 ? 'grid-cols-1 max-w-2xl' : concepts.length === 2 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'}`}>
        {concepts.map((concept, index) => (
          <ConceptVideo
            key={index}
            title={concept.title}
            description={concept.description}
            videoUrl={concept.videoUrl}
            thumbnail={concept.thumbnail}
          />
        ))}
      </div>

      {/* 分隔线 */}
      <div className="mt-8 border-t border-gray-200" />
    </div>
  );
}
