import React, { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  LayoutAnimation,
  ViewStyle,
} from "react-native";

export function animateLayout(): void {
  const isFabric = Boolean((globalThis as { nativeFabricUIManager?: unknown }).nativeFabricUIManager);
  if (isFabric) return;
  LayoutAnimation.configureNext({
    duration: 200,
    create: {
      type: LayoutAnimation.Types.easeInEaseOut,
      property: LayoutAnimation.Properties.opacity,
    },
    update: {
      type: LayoutAnimation.Types.easeInEaseOut,
    },
    delete: {
      type: LayoutAnimation.Types.easeInEaseOut,
      property: LayoutAnimation.Properties.opacity,
    },
  });
}

export const FadeSlideIn: React.FC<{
  children: React.ReactNode;
  triggerKey?: string | number;
  delay?: number;
  offsetY?: number;
  style?: ViewStyle;
}> = ({ children, triggerKey, delay = 0, offsetY = 10, style }) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(offsetY)).current;

  useEffect(() => {
    opacity.setValue(0);
    translateY.setValue(offsetY);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 190,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 210,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [triggerKey, delay, offsetY, opacity, translateY]);

  return (
    <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
};

export const StaggerCard: React.FC<{
  index: number;
  children: React.ReactNode;
  style?: ViewStyle;
}> = ({ children, style }) => {
  return <Animated.View style={style}>{children}</Animated.View>;
};

export const BookmarkPopView: React.FC<{
  active: boolean;
  children: React.ReactNode;
}> = ({ active, children }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const firstRun = useRef(true);

  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    Animated.sequence([
      Animated.timing(scale, {
        toValue: active ? 1.26 : 0.88,
        duration: 110,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 6,
        tension: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, [active, scale]);

  return <Animated.View style={{ transform: [{ scale }] }}>{children}</Animated.View>;
};
