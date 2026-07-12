import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Users, Zap } from 'lucide-react-native';

const listings = [
  { id: 1, prosumer: '0x123...abc', amount: 50, price: 7.5 },
  { id: 2, prosumer: '0x456...def', amount: 120, price: 17.0 },
  { id: 3, prosumer: '0x789...ghi', amount: 30, price: 4.8 },
];

export default function TradingScreen() {
  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <ScrollView className="flex-1 p-4">
        <View className="mb-6">
          <Text className="text-2xl font-bold text-gray-900">P2P Energy Trading</Text>
          <Text className="text-gray-500 text-sm mt-1">Buy solar directly from prosumers</Text>
        </View>

        <View className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden mb-6">
          <Text className="text-lg font-semibold text-gray-900 p-4 border-b border-gray-100">Available Listings</Text>
          {listings.map((listing) => (
            <View key={listing.id} className="flex-row justify-between items-center p-4 border-b border-gray-50">
              <View className="flex-1">
                <Text className="font-mono text-sm text-gray-900">{listing.prosumer}</Text>
                <View className="flex-row items-center mt-1">
                  <Zap size={14} color="#eab308" />
                  <Text className="text-gray-600 text-sm ml-1">{listing.amount} kWh</Text>
                </View>
              </View>
              <View className="items-end">
                <Text className="font-bold text-gray-900">${listing.price}</Text>
                <TouchableOpacity className="bg-green-600 px-3 py-1 rounded-lg mt-2">
                  <Text className="text-white text-xs font-bold">Buy Now</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>

        <View className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <Text className="text-lg font-semibold text-gray-900 mb-4">Sell Your Energy</Text>
          <TouchableOpacity className="bg-blue-600 py-3 rounded-xl items-center">
            <Text className="text-white font-bold">Create New Listing</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
