import React, { useState, useEffect } from 'react';
import { 
    StyleSheet, 
    Text, 
    View, 
    TextInput, 
    Pressable, 
    FlatList,
    Dimensions,
    ActivityIndicator
} from "react-native";
import Header from "../../../../../components/HeaderMedic";
import { StatusBar } from "expo-status-bar";
import { FontAwesome6 } from "@expo/vector-icons";
import { useRouter } from 'expo-router';

// Backend Imports
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { db } from '../../../../../firebase.config';

const { width, height } = Dimensions.get('window');

const DiaryListItem = ({ patient, onPress }: any) => {
    return (
        <Pressable 
            style={({ pressed }) => [
                styles.diaryItem, 
                pressed && styles.buttonPressed
            ]}
            onPress={onPress}
        >
            <View style={styles.patientInfoContainer}>
                <View style={styles.patientIcon}>
                    <FontAwesome6 name="user" size={width * 0.06} color="#fff" />
                </View>
                <View style={styles.patientTextInfo}>
                    <Text style={styles.patientName}>{patient.name}</Text>
                    <Text style={styles.patientDetails}>
                        {patient.ward && patient.bed ? `${patient.ward} - ${patient.bed}` : "No ward assigned"}
                    </Text>
                </View>
            </View>
            
            <View style={styles.actionIcons}>
                <FontAwesome6 name="chevron-right" size={width * 0.05} color="#1d1e24" />
            </View>
        </Pressable>
    );
};

export default function ManageDiaries() {
    const router = useRouter();
    const [searchQuery, setSearchQuery] = useState('');
    const [patients, setPatients] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Busca todos os usuários com role 'patient'
        const q = query(
            collection(db, "users"), 
            where("role", "==", "patient"),
            orderBy("name", "asc")
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const list = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setPatients(list);
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const filteredPatients = patients.filter(p => 
        p.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const handleOpenPatientReports = (patientId: string) => {
        // Navega para a pasta dinâmica [patientId] (que vamos criar a seguir)
        router.push({ 
            pathname: "/medic/diaries/[patientId]/", 
            params: { patientId } 
        });
    };

    return (
        <View style={styles.container}>
            <StatusBar style="light" />
            <Header title="Health2GO" onMenu={() => {}}/>
            
            <View style={styles.pageTitleContainer}>
                <FontAwesome6 name="book-medical" size={width * 0.06} color="#1d1e24" />
                <Text style={styles.pageTitleText}>Manage diaries</Text>
            </View>

            <View style={styles.searchContainer}>
                <View style={styles.searchBar}>
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Search"
                        placeholderTextColor="#888"
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                    />
                    <FontAwesome6 name="magnifying-glass" size={width * 0.05} color="#888" />
                </View>
            </View>

            {loading ? (
                <ActivityIndicator size="large" color="#4B9FFF" style={{marginTop: 50}} />
            ) : (
                <FlatList
                    data={filteredPatients}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item }) => (
                        <DiaryListItem 
                            patient={item} 
                            onPress={() => handleOpenPatientReports(item.id)}
                        />
                    )}
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={<Text style={{color:'#888', textAlign:'center', marginTop: 20}}>No patients found.</Text>}
                />
            )}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#282828',
    },
    pageTitleContainer: {
        flexDirection: 'row',
        backgroundColor: '#4B9FFF',
        width: '90%',
        alignSelf: 'center',
        paddingVertical: height * 0.015,
        borderRadius: width * 0.03,
        justifyContent: 'center',
        alignItems: 'center',
        gap: width * 0.03,
        marginTop: height * 0.02,
        marginBottom: height * 0.03,
    },
    pageTitleText: {
        fontSize: width * 0.05,
        fontWeight: 'bold',
        color: '#1d1e24',
    },
    searchContainer: {
        paddingHorizontal: width * 0.05,
        marginBottom: height * 0.02,
    },
    searchBar: {
        flexDirection: 'row',
        backgroundColor: '#EAD6FF',
        borderRadius: width * 0.03,
        paddingHorizontal: width * 0.04,
        alignItems: 'center',
        height: height * 0.06,
    },
    searchInput: {
        flex: 1,
        color: '#1d1e24',
        fontSize: width * 0.045,
        marginRight: width * 0.025,
    },
    listContent: {
        paddingHorizontal: width * 0.05,
        paddingBottom: height * 0.05,
    },
    diaryItem: {
        flexDirection: 'row',
        backgroundColor: '#EAD6FF',
        paddingVertical: height * 0.015,
        paddingHorizontal: width * 0.04,
        borderRadius: width * 0.03,
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: height * 0.015,
    },
    patientInfoContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    patientIcon: {
        width: width * 0.12,
        height: width * 0.12,
        borderRadius: width * 0.06,
        backgroundColor: 'rgba(0,0,0,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: width * 0.03,
    },
    patientTextInfo: {
        flex: 1,
    },
    patientName: {
        fontSize: width * 0.045,
        fontWeight: 'bold',
        color: '#1d1e24',
    },
    patientDetails: {
        fontSize: width * 0.035,
        color: '#555',
    },
    actionIcons: {
        flexDirection: 'row',
        gap: width * 0.04,
    },
    buttonPressed: {
        opacity: 0.9,
    }
})