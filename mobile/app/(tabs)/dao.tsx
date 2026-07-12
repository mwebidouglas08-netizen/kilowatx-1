import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Vote, TrendingUp } from 'lucide-react-native';

const proposals = [
  { id: 1, title: 'Expand Kisumu Micro-Grid by 20kW', status: 'Active', votesFor: 1250, votesAgainst: 300 },
  { id: 2, title: 'Adjust P2P Trading Fee to 0.5%', status: 'Active', votesFor: 800, votesAgainst: 950 },
];

export default function DAOScreen() {
  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <ScrollView className="flex-1 p-4">
        <View className="mb-6">
          <Text className="text-2xl font-bold text-gray-900">Community Energy DAO</Text>
          <Text className="text-gray-500 text-sm mt-1">Govern the grid collectively</Text>
        </View>

        <View className="flex-row gap-3 mb-6">
          <View className="flex-1 bg-white p-4 rounded-xl shadow-sm border border-gray-100">
            <Text className="text-gray-500 text-xs">Treasury</Text>
            <Text className="text-xl font-bold text-gray-900">$124.5k</Text>
          </View>
          <View className="flex-1 bg-white p-4 rounded-xl shadow-sm border border-gray-100">
            <Text className="text-gray-500 text-xs">Members</Text>
            <Text className="text-xl font-bold text-gray-900">1,240</Text>
          </View>
        </View>

        <Text className="text-lg font-semibold text-gray-900 mb-3">Governance Proposals</Text>
        {proposals.map((prop) => (
          <View key={prop.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-4">
            <Text className="font-bold text-gray-900">{prop.title}</Text>
            <View className="bg-blue-50 px-2 py-1 rounded-full mt-2 self-start">
              <Text className="text-blue-700 text-xs font-bold">{prop.status}</Text>
            </View>
            <View className="flex-row gap-4 mt-3">
              <Text className="text-sm text-green-600 flex-row items-center">
                <TrendingUp size={14} color="#16a34a" /> {prop.votesFor} For
              </Text>
              <Text className="text-sm text-red-600 flex-row items-center">
                <TrendingUp size={14} color="#dc2626" style={{ transform: [{ rotate: '180deg' }] }} /> {prop.votesAgainst} Against
              </Text>
            </View>
            <View className="flex-row gap-2 mt-4">
              <TouchableOpacity className="flex-1 bg-green-600 py-2 rounded-lg items-center">
                <Text className="text-white font-bold text-sm">Vote Yes</Text>
              </TouchableOpacity>
              <TouchableOpacity className="flex-1 bg-red-600 py-2 rounded-lg items-center">
                <Text className="text-white font-bold text-sm">Vote No</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
