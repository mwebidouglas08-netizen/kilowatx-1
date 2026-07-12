import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Coins, TrendingUp } from 'lucide-react-native';

const farms = [
  { id: 1, name: 'Garissa Solar Farm', capacity: '50 kW', apy: '8.5%', funded: 75, price: 50 },
  { id: 2, name: 'Mombasa Rooftop', capacity: '20 kW', apy: '7.2%', funded: 40, price: 20 },
];

export default function NFTsScreen() {
  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <ScrollView className="flex-1 p-4">
        <View className="mb-6">
          <Text className="text-2xl font-bold text-gray-900">Fractional Solar Ownership</Text>
          <Text className="text-gray-500 text-sm mt-1">Earn passive income from solar NFTs</Text>
        </View>

        {farms.map((farm) => (
          <View key={farm.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-4">
            <View className="h-32 bg-gradient-to-br from-yellow-400 to-orange-500 justify-center items-center">
              <Text className="text-white text-4xl font-bold">{farm.capacity}</Text>
            </View>
            <View className="p-4">
              <Text className="text-xl font-bold text-gray-900">{farm.name}</Text>
              <View className="flex-row justify-between items-center mt-3">
                <View>
                  <Text className="text-xs text-gray-500">Est. APY</Text>
                  <Text className="text-lg font-bold text-green-600 flex-row items-center">
                    <TrendingUp size={16} color="#16a34a" /> {farm.apy}
                  </Text>
                </View>
                <View className="items-end">
                  <Text className="text-xs text-gray-500">Fraction Price</Text>
                  <Text className="text-lg font-bold text-gray-900">${farm.price}</Text>
                </View>
              </View>
              <View className="mt-4">
                <View className="flex-row justify-between text-xs text-gray-500 mb-1">
                  <Text>Funded</Text>
                  <Text>{farm.funded}%</Text>
                </View>
                <View className="w-full bg-gray-200 rounded-full h-2">
                  <View className="bg-yellow-500 h-2 rounded-full" style={{ width: `${farm.funded}%` }} />
                </View>
              </View>
              <TouchableOpacity className="w-full bg-slate-900 py-3 rounded-xl items-center mt-4">
                <Text className="text-white font-bold">Invest Now</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
