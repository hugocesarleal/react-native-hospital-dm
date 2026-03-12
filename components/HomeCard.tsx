import { FontAwesome6 } from "@expo/vector-icons";
import { Dimensions, Pressable, StyleSheet, Text } from "react-native";
import { responsiveSize } from "../utils/responsiveSize";

const { width } = Dimensions.get('screen')

export default function HomeCard(props: {
    style_button?: object;
    style_text?: object;
    icon: string;
    text?: string;
    onPress?: () => void;
}) {

    return (
        <Pressable style={[props.style_button, styles.card]} onPress={props.onPress}>
            <FontAwesome6 name={props.icon} size={responsiveSize(22)} />
            <Text style={[props.style_text, styles.text]}>{props.text}</Text>
        </Pressable>
    )
}
const styles = StyleSheet.create({
    card: {
        width: width * 0.55,
        paddingVertical: 10,
        borderRadius: 10,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 16,
    },
    text: {
        fontWeight: "bold",
        fontSize: responsiveSize(20)
    },
});