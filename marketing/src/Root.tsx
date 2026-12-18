import React from "react";
import { Composition } from "remotion";
import { FeaturePreview, Trailer } from "./Trailer";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="TrailerLandscape"
        component={Trailer}
        durationInFrames={1620}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ format: "landscape" as const }}
      />
      <Composition
        id="TrailerVertical"
        component={Trailer}
        durationInFrames={1620}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ format: "vertical" as const }}
      />
      <Composition
        id="PreviewOrganize"
        component={FeaturePreview}
        durationInFrames={360}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ feature: "organize" as const, format: "landscape" as const }}
      />
      <Composition
        id="PreviewExplore"
        component={FeaturePreview}
        durationInFrames={360}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ feature: "explore" as const, format: "landscape" as const }}
      />
      <Composition
        id="PreviewCreate"
        component={FeaturePreview}
        durationInFrames={360}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ feature: "create" as const, format: "landscape" as const }}
      />
      <Composition
        id="PreviewOrganizeVertical"
        component={FeaturePreview}
        durationInFrames={360}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ feature: "organize" as const, format: "vertical" as const }}
      />
    </>
  );
};
