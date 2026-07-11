const transactions = [
  { hash: "0x123...abc", type: "Top-Up", amount: "+10 kWh", time: "2 mins ago", status: "Confirmed" },
  { hash: "0x456...def", type: "Consumption", amount: "-1.2 kWh", time: "5 mins ago", status: "Confirmed" },
  { hash: "0x789...ghi", type: "P2P Purchase", amount: "+5 kWh", time: "1 hour ago", status: "Confirmed" },
];

export function TransactionAuditTable() {
  return (
    <div className="overflow-x-auto -mx-4 sm:mx-0">
      <div className="inline-block min-w-full align-middle">
        <div className="overflow-hidden shadow-sm ring-1 ring-black ring-opacity-5 sm:rounded-lg">
          <table className="min-w-[600px] divide-y divide-gray-200 w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tx Hash</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Time</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {transactions.map((tx) => (
                <tr key={tx.hash}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-blue-600 font-mono">{tx.hash}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{tx.type}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{tx.amount}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{tx.time}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                      {tx.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
