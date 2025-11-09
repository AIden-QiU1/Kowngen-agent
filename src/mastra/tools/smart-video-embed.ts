import { createTool } from "@mastra/core";
import z from "zod";
import { ToolCallOptions } from "ai";

// 生成简洁的视频章节组件代码 - 只支持完整播放模式
function generateSimpleVideoSectionCode(params: {
  videoUrl: string;
  thumbnail: string;
  duration: number;
  sectionIndex: number;
}): string {
  const { videoUrl, thumbnail, duration, sectionIndex } = params;

  return `import { useRef, useState } from 'react';
import { Card } from "../ui/card";
import section_doc from "./section-${sectionIndex}.md?raw";

export default function Section${sectionIndex}WithVideo(props) {
  const [isLoading, setIsLoading] = useState(false);
  const videoRef = useRef(null);

  const handleVideoLoad = () => {
    setIsLoading(false);
  };

  const handleVideoError = () => {
    setIsLoading(false);
    console.error("视频加载失败");
  };

  return (
    <div className="space-y-6">
      {/* 视频播放区域 */}
      <Card className="p-6">
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-center">教学视频</h3>
          <p className="text-sm text-gray-600 text-center">
            ${duration}秒教学内容 · 含专业配音讲解
          </p>
        </div>

        {/* 完整视频播放 */}
        <div className="relative">
          {isLoading && (
            <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center z-10 rounded-lg">
              <div className="text-white text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto mb-2"></div>
                <div>加载视频中...</div>
              </div>
            </div>
          )}

          <video
            ref={videoRef}
            src="${videoUrl}"
            controls
            className="w-full max-w-3xl mx-auto rounded-lg shadow-lg bg-black"
            poster="${thumbnail}"
            preload="metadata"
            onLoadStart={() => setIsLoading(true)}
            onCanPlay={handleVideoLoad}
            onError={handleVideoError}
            style={{ minHeight: '400px' }}
          >
            您的浏览器不支持视频播放
          </video>
        </div>

        {/* 学习提示 */}
        <div className="mt-4 p-4 bg-blue-50 rounded-lg">
          <div className="flex items-start space-x-2">
            <div className="text-blue-600 mt-1">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="text-sm text-blue-800">
              <p className="font-medium mb-1">学习提示</p>
              <p>建议开启声音观看。视频包含引入、概念、演示、总结四个部分，帮助你完整理解本节内容。</p>
            </div>
          </div>
        </div>
      </Card>

      {/* 教学内容 */}
      <div className="prose prose-sm max-w-none">
        <div dangerouslySetInnerHTML={{ __html: section_doc }} />
      </div>

      {/* 交互内容区域 */}
      <div id="interactive-content">
        {/* 交互组件将在这里动态插入 */}
      </div>
    </div>
  );
}`;
}

export const SmartVideoEmbedTool = createTool({
  id: "SmartVideoEmbed",
  description: "生成简洁的视频章节组件，支持带配音的教学视频播放",
  inputSchema: z.object({
    videoUrl: z.string().describe("拼接完成的完整视频URL"),
    thumbnail: z.string().describe("视频缩略图"),
    duration: z.number().describe("视频总时长(秒)"),
    sectionIndex: z.number().describe("章节索引")
  }),
  outputSchema: z.string().describe("生成的React组件代码"),
  execute: async (
    { context },
    { abortSignal }: ToolCallOptions
  ) => {
    const { videoUrl, thumbnail, duration, sectionIndex } = context;

    console.log("生成简洁视频章节组件:", sectionIndex);

    try {
      const componentCode = generateSimpleVideoSectionCode({
        videoUrl,
        thumbnail,
        duration,
        sectionIndex
      });

      console.log("视频章节组件代码生成成功");
      return componentCode;

    } catch (error) {
      console.error("生成视频章节组件失败:", error);
      throw error;
    }
  },
});