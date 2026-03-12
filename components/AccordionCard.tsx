import { useRef, useState, useEffect } from "react";
import { Animated, Pressable, StyleSheet, Text, View, LayoutChangeEvent } from "react-native";
import { FontAwesome6 } from "@expo/vector-icons";

export default function AccordionCard(props: {
    icon: string;
    title: string;
    expanded: boolean;
    onPress: () => void;
    children: any;
    color?: string;
}) {

    const heightAnim = useRef(new Animated.Value(0)).current;
    const [contentHeight, setContentHeight] = useState(0);

    useEffect(() => {
        Animated.timing(heightAnim, {
            toValue: props.expanded ? 1 : 0,
            duration: 250,
            useNativeDriver: false
        }).start();
    }, [props.expanded]);

    const animatedHeight = heightAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, contentHeight]
    });

    const handleContentLayout = (event: LayoutChangeEvent) => {
        const { height } = event.nativeEvent.layout;
        setContentHeight(height);
    };

    return (
        <View style={[styles.card, { backgroundColor: props.color }]}>
            <Pressable onPress={props.onPress} style={styles.header}>
                <FontAwesome6 name={props.icon} size={20} />
                <Text style={styles.title}>{props.title}</Text>
                <FontAwesome6
                    name={props.expanded ? "chevron-up" : "chevron-down"}
                    size={16}
                />
            </Pressable>

            <Animated.View style={[styles.content, { height: animatedHeight }]}>
                <View
                    style={styles.contentContainer}
                    onLayout={handleContentLayout}
                >
                    {props.children}
                </View>
            </Animated.View>

        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        width: "80%",
        borderRadius: 10,
        overflow: "hidden",
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        padding: 14,
        gap: 10,
    },
    title: {
        fontSize: 18,
        fontWeight: "bold",
        flex: 1
    },
    content: {
        overflow: "hidden",
        backgroundColor: "#e9e9e9ff"
    },
    contentContainer: {
        width: "100%",
        padding: 10
    }
});