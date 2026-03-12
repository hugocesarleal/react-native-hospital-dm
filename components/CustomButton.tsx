import { Pressable, StyleSheet, Text } from "react-native";

export default function CustomButtom(props: {
    style_button?: object;
    style_text?: object;
    text?: string;
    onPress?: () => void;
}) {
    return (
        <Pressable style={props.style_button} onPress={props.onPress}>
            <Text style={props.style_text}>{props.text}</Text>
        </Pressable>
    )
}