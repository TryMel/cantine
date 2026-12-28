import { useEffect, useRef, type PropsWithChildren } from "react";
import { Animated, Easing, type StyleProp, type ViewStyle } from "react-native";

interface Proprietes extends PropsWithChildren {
  delai?: number;
  distance?: number;
  style?: StyleProp<ViewStyle>;
}

export function Apparition({ children, delai = 0, distance = 12, style }: Proprietes) {
  const opacite = useRef(new Animated.Value(0)).current;
  const translation = useRef(new Animated.Value(distance)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacite, {
        toValue: 1,
        duration: 280,
        delay: delai,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true
      }),
      Animated.timing(translation, {
        toValue: 0,
        duration: 320,
        delay: delai,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true
      })
    ]).start();
  }, [delai, opacite, translation]);

  return (
    <Animated.View style={[style, { opacity: opacite, transform: [{ translateY: translation }] }]}>
      {children}
    </Animated.View>
  );
}
