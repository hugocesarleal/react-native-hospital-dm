import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, Alert } from 'react-native';
import Logo from '../../images/app_hospitalar.svg';
import CustomButtom from '../../components/CustomButton';
import { FontAwesome6 } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { auth, db } from '../../firebase.config';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';

export default function Login() {
  // O hook useRouter deve ficar DENTRO do componente
  const router = useRouter(); 

  const [hide, setHide] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false); // Adicionei um estado de loading opcional

  return (
    <View style={{ flexDirection: 'row', flex: 1 }}>
      <View style={[styles.container, { flex: 1 }]}>
        <Logo width={120} height={50} />
        <Text style={styles.header_text}>Sign into your account</Text>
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
              secureTextEntry={hide}
              value={password}
              onChangeText={setPassword}
            />
            <Pressable onPress={() => setHide(!hide)}>
              <FontAwesome6 name={hide ? 'eye' : 'eye-slash'} size={18} color={'#666'} />
            </Pressable>
          </View>
        </View>
        
        <CustomButtom
          text={loading ? 'Loading...' : 'Login'}
          style_button={{
            backgroundColor: '#2f78ffff',
            padding: 10,
            borderRadius: 8,
            width: 150,
            alignSelf: 'center',
            marginTop: 5,
            opacity: loading ? 0.7 : 1
          }}
          style_text={{
            color: 'white',
            textAlign: 'center',
            fontWeight: 'bold',
            fontSize: 16 // Corrigido de "90%" que pode dar aviso em alguns RN
          }}
          onPress={async () => {
            if (loading) return;
            setLoading(true);

            try {
              // 1. Autenticação no Firebase Auth
              const userCred = await signInWithEmailAndPassword(auth, email, password);
              const userUid = userCred.user.uid;

              // 2. Busca dados no Firestore
              const userDocRef = doc(db, "users", userUid);
              const userDoc = await getDoc(userDocRef);

              if (userDoc.exists()) {
                const userData = userDoc.data();

                // --- ALTERAÇÃO PRINCIPAL AQUI ---
                // Verifica se é o primeiro acesso
                if (userData?.firstLogin === true) {
                  // Se for true, manda para a tela de mudar senha
                  router.replace("/(auth)/change-password");
                } else {
                  // Se não, manda para a Home normal baseada na role
                  // Usar 'replace' evita que o usuário volte para login ao clicar em voltar
                  if (userData?.role) {
                    router.replace(`/${userData.role}/home`);
                  } else {
                    Alert.alert("Erro", "Tipo de usuário não definido.");
                  }
                }
                // -------------------------------
              } else {
                Alert.alert("Erro", "Usuário não encontrado no banco de dados.");
              }
            } catch (error: any) {
              console.error(error);
              Alert.alert("Erro no Login", "Verifique seu email e senha.");
            } finally {
              setLoading(false);
            }
          }}
        />

        <CustomButtom
          text='Create account'
          style_button={{
            backgroundColor: '#9b9b9bff',
            padding: 10,
            borderRadius: 8,
            width: 150,
            alignSelf: 'center'
          }}
          style_text={{
            color: 'white',
            textAlign: 'center',
            fontWeight: 'bold',
            fontSize: 16
          }}
          onPress={() => router.push("register")}
        />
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
    gap: 12,
    backgroundColor: '#fff' // Garante fundo branco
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