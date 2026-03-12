import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Logo from '../../images/app_hospitalar.svg';
import CustomButtom from '../../components/CustomButton';
import { useRouter } from "expo-router";
import { auth, db } from '../../firebase.config';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';

const router = useRouter();

export default function Login() {

  // const user = auth.currentUser
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  return (
    <View style={{ flexDirection: 'row', flex: 1 }}>
      <View style={[styles.container, { flex: 1 }]}>
        <Logo width={120} height={50} />
        <Text style={styles.header_text}>Create your account</Text>
        <View style={{ width: 300, gap: 10 }}>
          <TextInput
            placeholder='E-mail'
            placeholderTextColor={'grey'}
            style={styles.text_input}
            value={email}
            onChangeText={setEmail}
          />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <TextInput
              placeholder='Password'
              placeholderTextColor={'grey'}
              style={[styles.text_input, { flex: 1 }]}
              secureTextEntry={true}
              value={password}
              onChangeText={setPassword}
            />
          </View><View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <TextInput
              placeholder='Confirm password'
              placeholderTextColor={'grey'}
              style={[styles.text_input, { flex: 1 }]}
              secureTextEntry={true}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
            />
          </View>
        </View>
        <CustomButtom
          text='Create account'
          style_button={{
            backgroundColor: '#0ba73aff',
            padding: 10,
            borderRadius: 8,
            width: 150,
            alignSelf: 'center',
            marginTop: 5
          }}
          style_text={{
            color: 'white',
            textAlign: 'center',
            fontWeight: 'bold',
            fontSize: "90%"
          }}
          onPress={async() => {
            try {
              if (password === confirmPassword) {
                const userCred = await createUserWithEmailAndPassword(auth, email, password)
                await setDoc(doc(db, "users", userCred.user.uid), {
                  email: email,
                  role: 'patient',
                  name: '',
                  telephone: ''
                })
                router.push("/patient/home");
              }
            } catch (error) {
              alert(error);
            }
          }}
        />
        <Pressable
          onPress={() => router.replace('login')}>
          <Text
            style={{color: '#178d9cff'}}>
            Already have an account?
          </Text>
        </Pressable>
        <StatusBar style="auto" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12
  },

  text_input: {
    padding: 10,
    borderWidth: 2.0,
    borderColor: '#d1d1d1ff',
    borderRadius: 8,
    width: "100%",
  },

  header_text: {
    fontWeight: 'bold',
    fontSize: 20,
    color: '#1d1e24ff'
  }
});
