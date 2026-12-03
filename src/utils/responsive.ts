import { useWindowDimensions } from "react-native";

export interface ResponsiveMetrics {
  width: number;
  height: number;
  isCompact: boolean; // < 360dp narrow phones
  isTablet: boolean;  // >= 600dp large tablets / foldables
  gridColumns: number;
  tileWidthPercent: `${number}%`;
  horizontalPad: number;
  maxContentWidth: number;
  arabicScale: number;
  urduScale: number;
}

export function useResponsive(): ResponsiveMetrics {
  const { width, height } = useWindowDimensions();
  const isCompact = width < 360;
  const isTablet = width >= 600;
  const gridColumns = isTablet ? 4 : isCompact ? 2 : 3;
  // Account cleanly for 8px flex gap across columns
  const tileWidthPercent: `${number}%` =
    gridColumns === 4 ? "23.6%" : gridColumns === 2 ? "48.6%" : "31.5%";
  const horizontalPad = isTablet ? 24 : isCompact ? 12 : 16;
  const maxContentWidth = isTablet ? 760 : width;
  const arabicScale = isCompact ? 0.9 : isTablet ? 1.12 : 1;
  const urduScale = isCompact ? 0.92 : isTablet ? 1.08 : 1;

  return {
    width,
    height,
    isCompact,
    isTablet,
    gridColumns,
    tileWidthPercent,
    horizontalPad,
    maxContentWidth,
    arabicScale,
    urduScale,
  };
}
