import { useRef, useState } from "react";
import { Play, Pause, Maximize2 } from "lucide-react";

interface ConceptVideoProps {
  title: string;
  description: string;
  videoUrl: string;
  thumbnail: string;
}

export function ConceptVideo({ title, description, videoUrl, thumbnail }: ConceptVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showControls, setShowControls] = useState(false);

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleFullscreen = () => {
    if (videoRef.current) {
      if (videoRef.current.requestFullscreen) {
        videoRef.current.requestFullscreen();
      }
    }
  };

  return (
    <div className="flex flex-col gap-3 p-4 bg-white rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
      {/* 标题 */}
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
        <p className="text-sm text-gray-600">{description}</p>
      </div>

      {/* 视频播放器 */}
      <div
        className="relative aspect-video bg-gray-100 rounded-md overflow-hidden group cursor-pointer"
        onMouseEnter={() => setShowControls(true)}
        onMouseLeave={() => setShowControls(false)}
        onClick={togglePlay}
      >
        <video
          ref={videoRef}
          src={videoUrl}
          poster={thumbnail}
          className="w-full h-full object-cover"
          onEnded={() => setIsPlaying(false)}
        />

        {/* 控制按钮 */}
        <div
          className={`absolute inset-0 flex items-center justify-center bg-black/20 transition-opacity ${
            showControls || !isPlaying ? "opacity-100" : "opacity-0"
          }`}
        >
          <button
            onClick={(e) => {
              e.stopPropagation();
              togglePlay();
            }}
            className="p-4 bg-white/90 rounded-full hover:bg-white transition-colors"
          >
            {isPlaying ? (
              <Pause className="w-8 h-8 text-blue-600" />
            ) : (
              <Play className="w-8 h-8 text-blue-600" />
            )}
          </button>
        </div>

        {/* 全屏按钮 */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleFullscreen();
          }}
          className={`absolute bottom-2 right-2 p-2 bg-white/90 rounded-md hover:bg-white transition-all ${
            showControls ? "opacity-100" : "opacity-0"
          }`}
        >
          <Maximize2 className="w-4 h-4 text-gray-700" />
        </button>
      </div>
    </div>
  );
}
