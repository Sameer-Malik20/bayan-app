import React from "react";
import { StyleProp, Text, TextStyle } from "react-native";
import { ThemePalette } from "../theme/tokens";
import { splitHighlightSegments } from "../utils/formatters";

export const HighlightText: React.FC<{
  text: string;
  query?: string;
  palette: ThemePalette;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}> = ({ text, query, palette, style, numberOfLines }) => {
  const q = (query ?? "").trim();
  if (!q) {
    return (
      <Text style={style} numberOfLines={numberOfLines}>
        {text}
      </Text>
    );
  }
  const segments = splitHighlightSegments(text, q);
  return (
    <Text style={style} numberOfLines={numberOfLines}>
      {segments.map((seg, i) =>
        seg.match ? (
          <Text
            key={i}
            style={{
              backgroundColor: palette.goldSoft,
              color: palette.gold,
              fontWeight: "800",
            }}
          >
            {seg.text}
          </Text>
        ) : (
          <React.Fragment key={i}>{seg.text}</React.Fragment>
        )
      )}
    </Text>
  );
};
