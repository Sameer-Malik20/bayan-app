import React from "react";
import { Image, StyleSheet, View } from "react-native";

export const BayanLogo: React.FC<{ size?: number }> = ({ size = 42 }) => (
  <View
    style={[
      styles.frame,
      {
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.28),
      },
    ]}
  >
    <Image
      source={require("../../assets/icon.png")}
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.28) }}
      resizeMode="cover"
    />
  </View>
);

const styles = StyleSheet.create({
  frame: {
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.45)",
    backgroundColor: "#0A1328",
  },
});
