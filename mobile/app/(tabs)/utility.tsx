import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Building2, Zap, CreditCard } from 'lucide-react-native';

export default function UtilityScreen() {
  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <ScrollView className="flex-1 p-4">
        <View className="mb-6">
          <Text className="text-2xl font-bold text-gray-900">Utility Integration</Text>
          <Text className="text-gray-500 text-sm mt-1">Buy tokens with stablecoins</Text>
        </View>

        <View className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-4">
          <View className="flex-row items-center gap-2 mb-3">
            <Zap size={20} color="#eab308" />
            <Text className="text-lg font-semibold text-gray-900">Link Prepaid Meter</Text>
          </View>
          <Text className="text-gray-600 text-sm mb-4">Connect your existing utility meter to your KilowattX wallet.</Text>
          <TouchableOpacity className="bg-slate-900 py-3 rounded-xl items-center">
            <Text className="text-white font-bold">Link Meter</Text>
          </TouchableOpacity>
        </View>

        <View className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <View className="flex-row items-center gap-2 mb-3">
            <CreditCard size={20} color="#3b82f6" />
            <Text className="text-lg font-semibold text-gray-900">Buy Utility Tokens</Text>
          </View>
          <Text className="text-gray-600 text-sm mb-4">Instantly purchase prepaid tokens using USDC or cKES.</Text>
          
          <View className="bg-gray-50 p-3 rounded-lg flex-row justify-between mb-4 border border-gray-100">
            <Text className="text-gray-600 text-sm">You pay:</Text>
            <Text className="font-bold text-gray-900">~$7.80 USDC</Text>
          </View>

          <TouchableOpacity className="bg-blue-600 py-3 rounded-xl items-center">
            <Text className="text-white font-bold">Purchase Token</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
