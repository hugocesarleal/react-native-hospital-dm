import React from 'react';
import { Pressable, StyleSheet, ViewStyle } from 'react-native';
import { FontAwesome6 } from '@expo/vector-icons';

interface AddButtonProps {
    size?: number;
    color?: string;
    icon?: string;
    iconColor?: string;
    style?: ViewStyle;
    onPress?: () => void;
}

export default function AddButton({
    size = 40,
    color = "#4cd14e",
    icon = "plus",
    iconColor = "white",
    style,
    onPress
}: AddButtonProps) {
    return (
        <Pressable
            style={({ pressed }) => [
                styles.button,
                {
                    width: size,
                    height: size,
                    borderRadius: size / 2,
                    backgroundColor: color,
                    opacity: pressed ? 0.8 : 1,
                    transform: [{ scale: pressed ? 0.95 : 1 }]
                },
                style
            ]}
            onPress={onPress}
        >
            <FontAwesome6 
                name={icon} 
                size={size * 0.5} 
                color={iconColor} 
            />
        </Pressable>
    );
}

const styles = StyleSheet.create({
    button: {
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 5,
    }
});