import { PixelRatio } from "react-native";

export function responsiveSize(value: number) {
    return PixelRatio.getFontScale() * value
}