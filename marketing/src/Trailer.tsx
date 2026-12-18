import React from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import product from "../config/product.json";

type Format = "landscape" | "vertical";
type Feature = "organize" | "explore" | "create";

const fontFace = `
@font-face { font-family: Outfit; src: url(${staticFile("fonts/outfit-latin-500.woff2")}) format("woff2"); font-weight: 500; }
@font-face { font-family: Outfit; src: url(${staticFile("fonts/outfit-latin-700.woff2")}) format("woff2"); font-weight: 700; }
@font-face { font-family: Sora; src: url(${staticFile("fonts/sora-latin-700.woff2")}) format("woff2"); font-weight: 700; }
`;

const Shell: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ backgroundColor: product.background, color: product.text }}>
    <style>{fontFace}</style>
    {children}
  </AbsoluteFill>
);

const Fade: React.FC<{ children: React.ReactNode; duration: number }> = ({
  children,
  duration,
}) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 12, duration - 12, duration], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return <AbsoluteFill style={{ opacity }}>{children}</AbsoluteFill>;
};

const KenBurns: React.FC<{
  src: string;
  duration: number;
  fromScale?: number;
  toScale?: number;
  panX?: number;
  panY?: number;
}> = ({ src, duration, fromScale = 1.04, toScale = 1.16, panX = -2.5, panY = -1.5 }) => {
  const frame = useCurrentFrame();
  const scale = interpolate(frame, [0, duration], [fromScale, toScale], {
    extrapolateRight: "clamp",
  });
  const x = interpolate(frame, [0, duration], [0, panX], { extrapolateRight: "clamp" });
  const y = interpolate(frame, [0, duration], [0, panY], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Img
        src={src}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          transform: `scale(${scale}) translate(${x}%, ${y}%)`,
        }}
      />
    </AbsoluteFill>
  );
};

const VideoPlate: React.FC<{ src: string; startFrom?: number }> = ({ src, startFrom = 0 }) => (
  <AbsoluteFill>
    <OffthreadVideo
      src={src}
      startFrom={startFrom}
      muted
      style={{ width: "100%", height: "100%", objectFit: "cover" }}
    />
  </AbsoluteFill>
);

const Vignette: React.FC = () => (
  <AbsoluteFill
    style={{
      background:
        "radial-gradient(ellipse at center, rgba(0,0,0,0) 42%, rgba(0,0,0,0.55) 100%)",
    }}
  />
);

const TitleBlock: React.FC<{
  kicker?: string;
  title: string;
  subtitle?: string;
  format: Format;
  align?: "left" | "center";
}> = ({ kicker, title, subtitle, format, align = "left" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 18, stiffness: 90 } });
  const y = interpolate(enter, [0, 1], [28, 0]);
  const vertical = format === "vertical";
  return (
    <div
      style={{
        position: "absolute",
        left: vertical ? 64 : 72,
        right: vertical ? 64 : 72,
        top: vertical ? undefined : 36,
        bottom: vertical ? 72 : undefined,
        textAlign: align,
        transform: `translateY(${y}px)`,
        opacity: enter,
        textShadow: "0 8px 28px rgba(0,0,0,0.75)",
        background: vertical
          ? "transparent"
          : "linear-gradient(180deg, rgba(7,9,11,0.92) 0%, rgba(7,9,11,0.55) 70%, rgba(7,9,11,0) 100%)",
        padding: vertical ? 0 : "8px 0 28px",
      }}
    >
      {kicker ? (
        <div
          style={{
            fontFamily: "Outfit, sans-serif",
            fontWeight: 500,
            letterSpacing: "0.28em",
            textTransform: "uppercase",
            color: product.accent,
            fontSize: vertical ? 22 : 18,
            marginBottom: 14,
          }}
        >
          {kicker}
        </div>
      ) : null}
      <div
        style={{
          fontFamily: "Sora, sans-serif",
          fontWeight: 700,
            fontSize: vertical ? 58 : 46,
          lineHeight: 1.05,
          textShadow: "0 10px 40px rgba(0,0,0,0.55)",
        }}
      >
        {title}
      </div>
      {subtitle ? (
        <div
          style={{
            marginTop: 16,
            fontFamily: "Outfit, sans-serif",
            fontSize: vertical ? 28 : 26,
            color: product.muted,
            maxWidth: vertical ? 900 : 820,
          }}
        >
          {subtitle}
        </div>
      ) : null}
    </div>
  );
};

const UiFrame: React.FC<{
  children: React.ReactNode;
  format: Format;
}> = ({ children, format }) => {
  const frame = useCurrentFrame();
  const scale = interpolate(frame, [0, 90], [1.0, 1.06], { extrapolateRight: "clamp" });
  const vertical = format === "vertical";
  return (
    <AbsoluteFill
      style={{
          padding: vertical ? "40px 28px 340px" : "150px 36px 28px",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          width: "100%",
          height: vertical ? "64%" : "100%",
          borderRadius: 18,
          overflow: "hidden",
          boxShadow: "0 30px 80px rgba(0,0,0,0.55)",
          border: "1px solid rgba(255,159,10,0.18)",
          transform: `scale(${scale})`,
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
};

const Intro: React.FC<{ format: Format }> = ({ format }) => {
  const frame = useCurrentFrame();
  const logoScale = interpolate(frame, [20, 70], [0.86, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const logoOpacity = interpolate(frame, [18, 48], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <Fade duration={240}>
      <VideoPlate src={staticFile("generated/intro-a.mp4")} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(7,9,11,0.25), rgba(7,9,11,0.72))" }} />
      <Vignette />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <Img
          src={staticFile("brand/orga-drone.png")}
          style={{
            width: format === "vertical" ? 168 : 132,
            opacity: logoOpacity,
            transform: `scale(${logoScale})`,
            filter: "drop-shadow(0 12px 30px rgba(0,0,0,0.45))",
          }}
        />
        <div
          style={{
            marginTop: 28,
            fontFamily: "Sora, sans-serif",
            fontSize: format === "vertical" ? 72 : 78,
            opacity: logoOpacity,
          }}
        >
          Orga Drone
        </div>
      </AbsoluteFill>
      <Sequence from={120}>
        <TitleBlock
          format={format}
          kicker="The problem"
          title="Hours of footage. Hard to find again."
          subtitle="Flights pile up. Places fade. The story gets buried in folders."
        />
      </Sequence>
    </Fade>
  );
};

const Organize: React.FC<{ format: Format }> = ({ format }) => (
  <Fade duration={360}>
    <AbsoluteFill style={{ backgroundColor: "#07090b" }} />
    <UiFrame format={format}>
      <OffthreadVideo
        src={staticFile("captures/organize.mp4")}
        muted
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          objectPosition: format === "vertical" ? "72% 40%" : "center",
          background: "#07090b",
        }}
      />
    </UiFrame>
    <TitleBlock
      format={format}
      kicker="Organize"
      title="Your library, still on your disk."
      subtitle="Browse, filter and rediscover photos and videos without moving a single original."
    />
  </Fade>
);

const Explore: React.FC<{ format: Format }> = ({ format }) => (
  <Fade duration={360}>
    <AbsoluteFill style={{ backgroundColor: "#07090b" }} />
    <UiFrame format={format}>
      <OffthreadVideo
        src={staticFile("captures/explore.mp4")}
        muted
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          objectPosition: format === "vertical" ? "55% 45%" : "center",
          background: "#07090b",
        }}
      />
    </UiFrame>
    <TitleBlock
      format={format}
      kicker="Explore"
      title="Find the flight behind the memory."
      subtitle="GPS locations, flight tracks and available telemetry stay connected to the footage."
    />
  </Fade>
);

const Create: React.FC<{ format: Format }> = ({ format }) => {
  const frame = useCurrentFrame();
  const showExport = frame > 280;
  return (
    <Fade duration={420}>
      <AbsoluteFill style={{ backgroundColor: "#07090b" }} />
      {showExport ? (
        <KenBurns src={staticFile("generated/export-poster.jpg")} duration={140} />
      ) : (
        <UiFrame format={format}>
          <OffthreadVideo
            src={staticFile("captures/create.mp4")}
            muted
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: format === "vertical" ? "50% 42%" : "center",
              background: "#07090b",
            }}
          />
        </UiFrame>
      )}
      {showExport ? <Vignette /> : null}
      <TitleBlock
        format={format}
        kicker="Create"
        title={showExport ? "A finished story, exported locally." : "Shape the memory in Studio."}
        subtitle={
          showExport
            ? "Trim, adjust color and export an MP4. Original files stay unchanged."
            : "Arrange clips, refine the image and preview the story on the timeline."
        }
      />
    </Fade>
  );
};

const Close: React.FC<{ format: Format }> = ({ format }) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 18], [0, 1], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ backgroundColor: product.background, opacity }}>
      <VideoPlate src={staticFile("generated/intro-b.mp4")} />
      <AbsoluteFill style={{ background: "rgba(7,9,11,0.62)" }} />
      <Vignette />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          padding: 64,
        }}
      >
        <Img src={staticFile("brand/orga-drone.png")} style={{ width: 108, marginBottom: 28 }} />
        <div style={{ fontFamily: "Sora, sans-serif", fontSize: format === "vertical" ? 52 : 58 }}>
          {product.tagline}
        </div>
        <div
          style={{
            marginTop: 22,
            fontFamily: "Outfit, sans-serif",
            fontSize: 28,
            color: product.accent,
          }}
        >
          {product.localFirst}
        </div>
        <div
          style={{
            marginTop: 14,
            fontFamily: "Outfit, sans-serif",
            fontSize: 22,
            color: product.muted,
          }}
        >
          {product.windowsEdition}
        </div>
        <div
          style={{
            marginTop: 28,
            fontFamily: "Outfit, sans-serif",
            fontSize: 22,
            letterSpacing: "0.04em",
          }}
        >
          {product.website.replace("https://", "")}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const Trailer: React.FC<{ format: Format }> = ({ format }) => {
  return (
    <Shell>
      <Audio src={staticFile("generated/underscore.mp3")} volume={0.28} />
      <Sequence from={0} durationInFrames={240}>
        <Intro format={format} />
      </Sequence>
      <Sequence from={240} durationInFrames={360}>
        <Organize format={format} />
      </Sequence>
      <Sequence from={600} durationInFrames={360}>
        <Explore format={format} />
      </Sequence>
      <Sequence from={960} durationInFrames={420}>
        <Create format={format} />
      </Sequence>
      <Sequence from={1380} durationInFrames={240}>
        <Close format={format} />
      </Sequence>
    </Shell>
  );
};

const FEATURE_COPY: Record<
  Feature,
  { kicker: string; title: string; clip: string; verticalClip: string }
> = {
  organize: {
    kicker: "Organize",
    title: "A local library for every flight.",
    clip: "captures/organize.mp4",
    verticalClip: "captures/organize-vertical.mp4",
  },
  explore: {
    kicker: "Explore",
    title: "Maps, GPS and flight context.",
    clip: "captures/explore.mp4",
    verticalClip: "captures/explore-vertical.mp4",
  },
  create: {
    kicker: "Create",
    title: "Studio edits that stay local.",
    clip: "captures/create.mp4",
    verticalClip: "captures/create-vertical.mp4",
  },
};

export const FeaturePreview: React.FC<{ feature: Feature; format: Format }> = ({
  feature,
  format,
}) => {
  const copy = FEATURE_COPY[feature];
  return (
    <Shell>
      <Audio src={staticFile("generated/underscore.mp3")} volume={0.24} />
      <UiFrame format={format}>
        <OffthreadVideo
          src={staticFile(format === "vertical" ? copy.verticalClip : copy.clip)}
          muted
          style={{ width: "100%", height: "100%", objectFit: format === "vertical" ? "contain" : "cover", background: "#07090b" }}
        />
      </UiFrame>
      <TitleBlock format={format} kicker={copy.kicker} title={copy.title} />
    </Shell>
  );
};
