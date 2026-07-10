import { View, Text, ScrollView } from 'react-native';
export default function MobileDashboard() {
  return (<ScrollView className="flex-1 p-4 bg-gray-50">
    <Text className="text-2xl font-bold">KilowattX Mobile</Text>
    <View className="bg-blue-600 p-6 rounded-2xl mt-4">
      <Text className="text-white text-sm">Balance</Text>
      <Text className="text-white text-4xl font-bold">14.5 kWh</Text>
    </View>
  </ScrollView>);
}