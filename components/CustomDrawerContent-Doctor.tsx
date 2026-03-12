import { DrawerContentComponentProps, DrawerContentScrollView, DrawerItem } from "@react-navigation/drawer";
import { StyleSheet, Text, View, Dimensions } from "react-native";
import { FontAwesome6 } from "@expo/vector-icons";
import { useRouter } from "expo-router";

// Usamos Dimensions para tornar os tamanhos responsivos
const { width } = Dimensions.get('window');

export default function CustomDrawerContent(props: DrawerContentComponentProps) {
    const router = useRouter();

    // --- TAMANHOS AUMENTADOS ---
    const iconSize = width * 0.04; // Aprox 24-25px (era 20)
    const fontSize = width * 0.035; // Aprox 18px (era ~16)
    // --- FIM DOS TAMANHOS ---

    return (
        <DrawerContentScrollView {...props} style={styles.drawer}>
            <View style={styles.header}>
                <Text style={styles.headerText}>Menu Doctor</Text>
            </View>

            <DrawerItem
                label="Home"
                labelStyle={[styles.label, { fontSize }]}
                icon={() => (<FontAwesome6 name="house" size={iconSize} color='#fff' />)}
                onPress={() => router.push("/doctor")}
                style={styles.drawerItem} // Aplica o novo estilo de item
            />

            <View style={styles.section}>
                <DrawerItem
                    label="My Patients"
                    labelStyle={[styles.label, { fontSize }]}
                    icon={() => (<FontAwesome6 name="user-injured" size={iconSize} color='#fff' />)}
                    onPress={() => router.push("/doctor/patients")}
                    style={styles.drawerItem}
                />
                <DrawerItem
                    label="My Requests"
                    labelStyle={[styles.label, { fontSize }]}
                    icon={() => (<FontAwesome6 name="heart-pulse" size={iconSize} color='#fff' />)}
                    onPress={() => router.push("/doctor/requests")}
                    style={styles.drawerItem}
                />
                <DrawerItem
                    label="My Diaries"
                    labelStyle={[styles.label, { fontSize }]}
                    icon={() => (<FontAwesome6 name="book-medical" size={iconSize} color='#fff' />)}
                    onPress={() => router.push("/doctor/diaries/")}
                    style={styles.drawerItem}
                />
                <DrawerItem
                    label="Chats"
                    labelStyle={[styles.label, { fontSize }]}
                    icon={() => (<FontAwesome6 name="comments" size={iconSize} color='#fff' />)}
                    onPress={() => router.push("/doctor/chats/")}
                    style={styles.drawerItem}
                />
                <DrawerItem
                    label="Profile"
                    labelStyle={[styles.label, { fontSize }]}
                    icon={() => (<FontAwesome6 name="user-doctor" size={iconSize} color='#fff' />)}
                    onPress={() => router.push("/doctor/profile")}
                    style={styles.drawerItem}
                />
            </View>
        </DrawerContentScrollView>
    );
}

const styles = StyleSheet.create({
    drawer: {
        backgroundColor: '#252229ff',
    },
    header: {
        paddingVertical: 20,
        paddingHorizontal: 20,
        marginBottom: 10, // Adiciona espaço abaixo do título
    },
    headerText: {
        fontWeight: 'bold',
        fontSize: width * 0.05, // Título maior
        color: '#fff',
    },
    section: {
        marginTop: 5, // Espaçamento entre o "Home" e o resto
    },
    drawerItem: {
        paddingVertical: 8, // Aumenta a altura de cada item
        marginVertical: 0, // Remove margens verticais padrão
    },
    label: {
        color: 'white',
        fontWeight: '500',
        
        marginLeft: 0, // Ajusta a posição do texto (comum ao aumentar ícones)
    }
})