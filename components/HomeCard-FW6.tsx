import FontAwesome6 from '@expo/vector-icons/FontAwesome5';
import { Dimensions, Pressable, StyleSheet, Text } from "react-native";

const {width, height} = Dimensions.get('screen')

export default function HomeCard(props: {
    style_button?: object;
    style_text?: object;
    icon: string;
    text?: string;
    onPress?: () => void;
}) {

    return (
        <Pressable style={[props.style_button, styles.card]} onPress={props.onPress}>
            <FontAwesome6 name={props.icon} size={width*0.06} />
            <Text style={[props.style_text, styles.text]}>{props.text}</Text>
        </Pressable>
    )
}
const styles = StyleSheet.create({
    card: {
        width: width * 0.7,
        paddingVertical: 20,
        borderRadius: 10,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 16,
    },
    text: {
        fontWeight: "bold",
        fontSize: width * 0.04
    },
});