import { DrawerContentComponentProps, DrawerContentScrollView, DrawerItem } from "@react-navigation/drawer";
import { Dimensions, StyleSheet, Text, View } from "react-native";
import { FontAwesome6 } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { auth, db } from "../firebase.config";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
const router = useRouter();
const { width } = Dimensions.get('window');

export default function CustomDrawerContent(props: DrawerContentComponentProps) {
    const [role, setRole] = useState('');
    const iconSize = width * 0.04;
    const fontSize = width * 0.035;

    useEffect(() => {
        const unsub = onAuthStateChanged(auth, async (user) => {
            if (user) {
                const snap = await getDoc(doc(db, "users", user.uid));
                const role = snap.data()?.role;
                setRole(role);
            }
            return unsub;
        })
    }, []);

    return (
        <DrawerContentScrollView {...props} style={styles.drawer}>
            <View style={{ padding: 20 }}>
                <Text style={{ fontWeight: 'bold', fontSize: 20, color: '#fff' }}>Menu</Text>
            </View>

            <View>
                <DrawerItem
                    label="Home"
                    labelStyle={styles.label}
                    icon={() => (<FontAwesome6 name="house" size={20} color='#fff' />)}
                    onPress={() => {                        
                        props.navigation.closeDrawer();
                        router.push(`/${role}/home`)
                    }}
                />
            </View>

            {role == 'admin' && (
                <View>
                    <DrawerItem
                        label="Hospital"
                        labelStyle={styles.label}
                        icon={() => (<FontAwesome6 name="hospital" size={20} color='#fff' />)}
                        onPress={() => {
                            props.navigation.closeDrawer();
                            router.push("/admin/hospital")
                        }}
                    />
                    <DrawerItem
                        label="Medics"
                        labelStyle={styles.label}
                        icon={() => (<FontAwesome6 name="user-doctor" size={20} color='#fff' />)}
                        onPress={() => {
                            props.navigation.closeDrawer();
                            router.push('admin/medic/medics'
                            )
                        }}
                    />
                    <DrawerItem
                        label="Patients"
                        labelStyle={styles.label}
                        icon={() => (<FontAwesome6 name="user-injured" size={20} color='#fff' />)}
                        onPress={() => {
                            props.navigation.closeDrawer();
                            router.push('admin/patient/patients')
                        }}
                    />
                </View>
            )}

            {role == 'medic' && (
                <View style={styles.section}>
                    <DrawerItem
                        label="My Patients"
                        labelStyle={[styles.label, { fontSize }]}
                        icon={() => (<FontAwesome6 name="user-injured" size={20} color='#fff' />)}
                        onPress={() => {
                            props.navigation.closeDrawer();
                            router.push("/medic/patients")
                        }}
                        style={styles.drawerItem}
                    />
                    <DrawerItem
                        label="My Requests"
                        labelStyle={[styles.label, { fontSize }]}
                        icon={() => (<FontAwesome6 name="heart-pulse" size={20} color='#fff' />)}
                        onPress={() => {
                            props.navigation.closeDrawer();
                            router.push("/medic/requests")
                        }}
                        style={styles.drawerItem}
                    />
                    <DrawerItem
                        label="My Diaries"
                        labelStyle={[styles.label, { fontSize }]}
                        icon={() => (<FontAwesome6 name="book-medical" size={20} color='#fff' />)}
                        onPress={() => {
                            props.navigation.closeDrawer();
                            router.push("/medic/diaries/")
                        }}
                        style={styles.drawerItem}
                    />
                    <DrawerItem
                        label="Chats"
                        labelStyle={[styles.label, { fontSize }]}
                        icon={() => (<FontAwesome6 name="comments" size={20} color='#fff' />)}
                        onPress={() => {
                            props.navigation.closeDrawer();
                            router.push("/medic/chats/")
                        }}
                        style={styles.drawerItem}
                    />
                    <DrawerItem
                        label="Profile"
                        labelStyle={[styles.label, { fontSize }]}
                        icon={() => (<FontAwesome6 name="user-doctor" size={20} color='#fff' />)}
                        onPress={() => {
                            props.navigation.closeDrawer();
                            router.push("/medic/profile")
                        }}
                        style={styles.drawerItem}
                    />
                </View>
            )}


            {role == 'patient' && (
                <View>
                    <DrawerItem
                        label="History"
                        labelStyle={styles.label}
                        icon={() => (<FontAwesome6 name="calendar-days" size={20} color='#fff' />)}
                        onPress={() => {
                            props.navigation.closeDrawer();
                            router.push("/patient/history")
                        }}
                    />
                    <DrawerItem
                        label="Requests"
                        labelStyle={styles.label}
                        icon={() => (<FontAwesome6 name="heart-circle-plus" size={20} color='#fff' />)}
                        onPress={() => {
                            props.navigation.closeDrawer();
                            router.push('patient/requests'
                            )
                        }}
                    />
                    <DrawerItem
                        label="Chats"
                        labelStyle={styles.label}
                        icon={() => (<FontAwesome6 name="comment-dots" size={20} color='#fff' />)}
                        onPress={() => {
                            props.navigation.closeDrawer();
                            router.push('patient/chats')
                        }}
                    />
                    <DrawerItem
                        label="Profile"
                        labelStyle={[styles.label, { fontSize }]}
                        icon={() => (<FontAwesome6 name="user" size={20} color='#fff' />)}
                        onPress={() => {
                            props.navigation.closeDrawer();
                            router.push("/patient/profile")
                        }}
                        style={styles.drawerItem}
                    />
                </View>
            )}


            <View>
                <DrawerItem
                    label="Logout"
                    labelStyle={styles.label}
                    icon={() => (<FontAwesome6 name="arrow-right-from-bracket" size={20} color='#fff' />)}
                    onPress={async () => {
                        try {
                            await signOut(auth);
                            router.replace('login')
                        } catch (error) {
                            console.error(error);
                            alert("error during sign out...")
                        }
                    }}
                />

            </View>
        </DrawerContentScrollView>
    );
}

const styles = StyleSheet.create({
    drawer: {
        backgroundColor: '#252229ff',
    },
    label: {
        color: 'white'
    },
    section: {
        marginTop: 5,
    },
    drawerItem: {
        paddingVertical: 8,
        marginVertical: 0,
    },
})