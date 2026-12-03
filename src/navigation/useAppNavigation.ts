import { useNavigation, type NavigationProp } from '@react-navigation/native';
import type { RootStackParamList } from './types';

/** AI-завдання Лаб 2: типізований хук навігації. */
export const useAppNavigation = () => useNavigation<NavigationProp<RootStackParamList>>();
