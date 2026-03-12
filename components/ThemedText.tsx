import { Text, TextProps } from 'react-native';

type AppTextProps = TextProps & {
  weight?: 'regular' | 'medium' | 'bold';
};

export default function ThemedText({ weight = 'regular', style, ...props }: AppTextProps) {
  let fontFamily = 'Inter_400Regular'; // padrão

  if (weight === 'medium') fontFamily = 'Inter_500Medium';
  if (weight === 'bold') fontFamily = 'Inter_700Bold';

  return (
    <Text
      {...props}
      style={[{ fontFamily, fontSize: 16, color: '#000' }, style]}
    />
  );
}
