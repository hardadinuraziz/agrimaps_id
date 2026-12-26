import AsyncStorage from '@react-native-async-storage/async-storage';

const ORG_KEY = '@agrimap/org_id';
const USER_KEY = '@agrimap/user';

export async function setOrgContext(orgId: string): Promise<void> {
  await AsyncStorage.setItem(ORG_KEY, orgId);
}

export async function getOrgContext(): Promise<string | null> {
  return AsyncStorage.getItem(ORG_KEY);
}

export async function clearOrgContext(): Promise<void> {
  await AsyncStorage.removeItem(ORG_KEY);
}

export async function setUserContext(user: any): Promise<void> {
  await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
}

export async function getUserContext(): Promise<any | null> {
  const raw = await AsyncStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function clearUserContext(): Promise<void> {
  await AsyncStorage.removeItem(USER_KEY);
}
