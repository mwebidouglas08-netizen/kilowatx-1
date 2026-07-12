import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Zap, TrendingUp, Leaf, RefreshCw, Users } from 'lucide-react-native';

export default function DashboardScreen() {
  const balance = 14.5;
  const usage = 1.2;
  const carbon = 45.2;

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <ScrollView className="flex-1 p-4">
        <View className="mb-6">
          <Text className="text-2xl font-bold text-gray-900">Personal Energy Dashboard</Text>
          <Text className="text-gray-500 text-sm mt-1">Smart Metering & Carbon Tracking</Text>
        </View>

        {/* Balance Card */}
        <View className="bg-gradient-to-r from-blue-600 to-indigo-600 p-6 rounded-2xl mb-4 shadow-lg">
          <Text className="text-blue-100 text-sm font-medium">Available Energy Balance</Text>
          <Text className="text-white text-4xl font-bold mt-1">{balance} kWh</Text>
          <Text className="text-blue-200 text-xs mt-2">≈ $2.10 USDC equivalent</Text>
          <TouchableOpacity className="bg-white/20 mt-4 py-2 px-4 rounded-lg flex-row items-center justify-center">
            <Text className="text-white font-semibold">Top Up via M-Pesa</Text>
          </TouchableOpacity>
        </View>

        {/* Stats Grid */}
        <View className="flex-row gap-3 mb-4">
          <View className="flex-1 bg-white p-4 rounded-xl shadow-sm border border-gray-100">
            <TrendingUp size={20} color="#3b82f6" />
            <Text className="text-gray-500 text-xs mt-2">Live Usage</Text>
            <Text className="text-gray-900 text-xl font-bold">{usage} kW</Text>
          </View>
          <View className="flex-1 bg-gradient-to-br from-green-500 to-emerald-600 p-4 rounded-xl shadow-sm">
            <Leaf size={20} color="#ffffff" />
            <Text className="text-green-100 text-xs mt-2">Carbon Saved</Text>
            <Text className="text-white text-xl font-bold">{carbon} kg</Text>
          </View>
        </View>

        {/* Automated Payments */}
        <View className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 mb-4">
          <View className="flex-row justify-between items-center">
            <View className="flex-row items-center gap-2">
              <RefreshCw size={20} color="#10b981" />
              <Text className="text-gray-900 font-semibold">Automated Payments</Text>
            </View>
            <View className="bg-green-100 px-3 py-1 rounded-full">
              <Text className="text-green-800 text-xs font-bold">Active</Text>
            </View>
          </View>
          <Text className="text-gray-500 text-xs mt-2">Auto top-up triggers at 5 kWh</Text>
        </View>

        {/* Audit Trail */}
        <View className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <Text className="text-lg font-semibold text-gray-900 mb-3">Tamper-Proof Audit Trail</Text>
          
          <View className="flex-row justify-between items-center py-3 border-b border-gray-100">
            <View className="flex-row items-center">
              <View className="bg-green-100 p-2 rounded-full mr-3">
                <Zap size={16} color="#16a34a" />
              </View>
              <View>
                <Text className="font-medium text-gray-900">Auto Top-Up</Text>
                <Text className="text-gray-500 text-xs">Smart Contract • 2 mins ago</Text>
              </View>
            </View>
            <Text className="font-bold text-green-600">+5.0 kWh</Text>
          </View>

          <View className="flex-row justify-between items-center py-3 border-b border-gray-100">
            <View className="flex-row items-center">
              <View className="bg-red-100 p-2 rounded-full mr-3">
                <Zap size={16} color="#dc2626" />
              </View>
              <View>
                <Text className="font-medium text-gray-900">Consumption</Text>
                <Text className="text-gray-500 text-xs">IoT Meter • 5 mins ago</Text>
              </View>
            </View>
            <Text className="font-bold text-red-600">-1.2 kWh</Text>
          </View>

          <View className="flex-row justify-between items-center py-3">
            <View className="flex-row items-center">
              <View className="bg-blue-100 p-2 rounded-full mr-3">
                <Users size={16} color="#2563eb" />
              </View>
              <View>
                <Text className="font-medium text-gray-900">P2P Purchase</Text>
                <Text className="text-gray-500 text-xs">Blockchain • 1 hour ago</Text>
              </View>
            </View>
            <Text className="font-bold text-blue-600">+10 kWh</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
