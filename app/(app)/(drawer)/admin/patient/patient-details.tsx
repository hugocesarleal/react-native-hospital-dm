import { Dimensions, ScrollView, StyleSheet, Text, View } from "react-native";
import Header from "../../../../../components/Header";
import TitleCard from "../../../../../components/TItleCard";
import { useLocalSearchParams } from "expo-router";
import { db } from "../../../../../firebase.config";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { PatientDiary } from "../../../../../interfaces/PatientDiary";
import { useEffect, useState } from "react";
import { Picker } from "@react-native-picker/picker";

const { width } = Dimensions.get("screen");

export default function AdminPatientDetails() {
  const { id_patient } = useLocalSearchParams<{ id_patient?: string }>();

  const [diaries, setDiaries] = useState<PatientDiary[] | []>([]);
  const [selectedDate, setSelectedDate] = useState("");

  function listenPatientsDiaries(id_patient: string) {
    const patientsDiaryColRef = query(collection(db, "users", id_patient, "diary"))

    return onSnapshot(patientsDiaryColRef, (snapshot) => {
      const diaries = snapshot.docs.map(doc => {
        return doc.data() as PatientDiary
      })

      setDiaries(diaries)
    })
  }

  useEffect(() => {
    if (id_patient) {
      const unsubscribe = listenPatientsDiaries(id_patient);
      return () => unsubscribe();
    }
  }, [id_patient]);

  useEffect(() => {
    if (!id_patient) return;

    const q = query(collection(db, "users", id_patient, "diary"), orderBy("date", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items = snapshot.docs.map(doc => doc.data() as PatientDiary);
      setDiaries(items);

      if (items.length > 0 && !selectedDate) {
        setSelectedDate(items[0].date);
      }
    });

    return () => unsubscribe();
  }, [id_patient]);

  if (diaries.length == 0) {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <Header title="" backScreen={true} />
        <TitleCard icon="user-injured" text={`Diaries`} color="#5BDE4F" />
        <View>
          <Text style={{color: "#fff", fontWeight: "bold"}}>This patient don't have any diary entry</Text>
        </View>
      </ScrollView >
    )
  } else {   
    const availableDates = diaries.map(d => d.date);
    const currentDiary = diaries.find(d => d.date === selectedDate);

    return (
      <ScrollView contentContainerStyle={styles.container}>
        <Header title="" backScreen={true} />
        <TitleCard icon="user-injured" text={`Diaries`} color="#5BDE4F" />
        <View>
          <Text style={styles.textTitle}>Date</Text>
          <Picker
            selectedValue={selectedDate}
            onValueChange={(itemValue) => setSelectedDate(itemValue)}
            style={styles.picker}
            dropdownIconColor="#000"
          >
            <Picker.Item label="Select a date..." value="" />
            {diaries.map((diary) => (
              <Picker.Item
                key={diary.date}
                label={diary.date}
                value={diary.date}
              />
            ))}
          </Picker>
          {currentDiary ? (
            <View>
              <Text style={styles.textTitle}>Clincal data</Text>
              <View style={[styles.clinicalData, { flex: 3 }]}>
                <View style={styles.clinicalRow}>
                  <Text style={styles.clinicalName}>Temperature</Text>
                  <Text style={[styles.textArea, { flex: 2 }]}>{currentDiary.temperature ? `${currentDiary.temperature} °c` : "N/A"}</Text>
                </View>
                <View style={styles.clinicalRow}>
                  <Text style={styles.clinicalName}>Blood pressure</Text>
                  <Text style={[styles.textArea, { flex: 2 }]}>{currentDiary.bloodPressure ? `${currentDiary.bloodPressure} mmHg` : "N/A"}</Text>
                </View>
                <View style={styles.clinicalRow}>
                  <Text style={styles.clinicalName}>Heart rate</Text>
                  <Text style={[styles.textArea, { flex: 2 }]}>{currentDiary.heartRate ? `${currentDiary.heartRate} bpm` : "N/A"}</Text>
                </View>
                <View style={styles.clinicalRow}>
                  <Text style={styles.clinicalName}>SpO2</Text>
                  <Text style={[styles.textArea, { flex: 2 }]}>{currentDiary.spO2 ? `${currentDiary.spO2}%` : "N/A"}</Text>
                </View>
                <View style={styles.clinicalRow}>
                  <Text style={styles.clinicalName}>Medication</Text>
                  <Text style={[styles.textArea, { flex: 2 }]}>{currentDiary.medication ? currentDiary.medication : "N/A"}</Text>
                </View>
              </View>
              <Text style={styles.textTitle}>Overview</Text>
              <Text style={styles.textArea}>{currentDiary.overview ? currentDiary.overview : "N/A"}</Text>
              <Text style={styles.textTitle}>Discharge notes</Text>
              <Text style={styles.textArea}>{currentDiary.dischargeNotes ? currentDiary.dischargeNotes : "N/A"}</Text>
            </View>
          ) : (
            <View style={{marginTop: 15}}>
              <Text style={{color: "#fff", fontWeight: "bold"}}>Please select a date to see the patient progress.</Text>
            </View>
          )
          }
        </View>
      </ScrollView >

    );
  }
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    gap: 10,
    zIndex: 1,
    overflow: "visible",
    marginBottom: 15,
    flex: 1,
    backgroundColor: '#282828'
  },
  clinicalData: {
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: '#2D2930',
    borderRadius: 10,
    padding: 10,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 5
  },
  clinicalRow: {
    flexDirection: "row",
    alignItems: "center",
    width: '100%',
  },
  clinicalName: {
    fontWeight: "bold",
    textAlign: 'right',
    flex: 1,
    marginRight: 10,
    color: "#fff"
  },
  textArea: {
    alignItems: "center",
    backgroundColor: 'white',
    borderColor: '#ddddddff',
    borderWidth: 2,
    borderRadius: 5,
    padding: 10,
    width: '100%'
  },
  textTitle: {
    fontWeight: "bold",
    marginLeft: 20,
    marginTop: 15,
    color: "#fff"
  },
  picker: {
    padding: 12,
    borderWidth: 2,
    borderColor: "#d1d1d1ff",
    borderRadius: 8,
    backgroundColor: 'white',
    width: width * 0.6,
  },
});
