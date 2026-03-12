import { FontAwesome6 } from "@expo/vector-icons";
import { Dimensions, Pressable, StyleSheet, Text, View } from "react-native";
import { responsiveSize } from "../utils/responsiveSize"

const { width } = Dimensions.get("screen");

export default function UserCard(props: {
    icon?: string;
    text?: string;
    detail?: string;
    options?: { label: string; action: () => void }[];
    isOpen?: boolean;
    onToggle?: () => void;
    onOptionAction?: (action: () => void) => void;
}) {

    return (
        <View style={styles.userCard}>
            {/* CARD */}
            <View style={{ flexDirection: "row", gap: 10, alignItems: "center", marginLeft: 15 }}>
                <FontAwesome6 name={props.icon} size={responsiveSize(45)} />
                <View>
                    <Text style={{ fontWeight: "bold", fontSize: responsiveSize(25) }}>
                        {props.text}
                    </Text>
                    {props.detail !== '' && (
                        <Text style={{ fontSize: responsiveSize(15) }}>
                            {props.detail}
                        </Text>
                    )}
                </View>
            </View>

            {/* BOTAO OPTIONS */}
            <Pressable onPress={props.onToggle} style={{ padding: 5 }}>
                <FontAwesome6 name="ellipsis-vertical" size={responsiveSize(20)} />
            </Pressable>

            {/* MENU DROPDOWN */}
            {props.isOpen && (
                <View style={styles.dropdown}>
                    {props.options?.map((opt, index) => (
                        <Pressable
                            key={index}
                            onPress={() => props.onOptionAction?.(opt.action)}
                            style={styles.dropdownItem}
                        >
                            <Text>{opt.label}</Text>
                        </Pressable>
                    ))}
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    userCard: {
        width: width * 0.7,
        backgroundColor: "#ecececff",
        borderRadius: 10,
        alignItems: "center",
        justifyContent: "space-between",
        flexDirection: "row",
        padding: 10,
        shadowColor: "#00000009",
        shadowOffset: { width: 2, height: 2 },
        shadowOpacity: 5,
        position: "relative",
        overflow: "visible"
    },
    dropdown: {
        position: "absolute",
        top: "100%",
        right: 10,
        backgroundColor: "white",
        borderWidth: 1,
        borderColor: "#ccc",
        borderRadius: 8,
        width: 150,
        zIndex: 9999,
        elevation: 20,
        paddingVertical: 5
    },
    dropdownItem: {
        padding: 10
    }
});