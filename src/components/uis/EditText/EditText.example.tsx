import {useState} from 'react';
import {View} from 'react-native';

import {EditText} from './EditText';

export default function SignUpForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const passwordTooShort = password.length > 0 && password.length < 8;

  return (
    <View style={{gap: 24}}>
      <EditText
        autoComplete="email"
        decoration="boxed"
        label="Email"
        onChangeText={setEmail}
        placeholder="you@example.com"
        required
        textInputProps={{keyboardType: 'email-address'}}
        value={email}
      />
      <EditText
        decoration="boxed"
        error={passwordTooShort ? 'Use at least 8 characters' : undefined}
        label="Password"
        onChangeText={setPassword}
        required
        secureTextEntry
        value={password}
      />
    </View>
  );
}
