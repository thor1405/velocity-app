import { create } from 'zustand';
import axios from 'axios';

const useFinanceStore = create((set, get) => ({
  transactions: [],
  categories: [],
  loading: false,
  
  fetchData: async (token) => {
    set({ loading: true });
    const config = { headers: { Authorization: `Bearer ${token}` } };
    try {
      const resTx = await axios.get('http://localhost:5000/api/transactions', config);
      set({ transactions: resTx.data, loading: false });
    } catch (err) {
      set({ loading: false });
    }
  },

  addTransaction: async (txData, token) => {
    const config = { headers: { Authorization: `Bearer ${token}` } };
    const res = await axios.post('http://localhost:5000/api/transactions', txData, config);
    set((state) => ({ transactions: [res.data, ...state.transactions] }));
  }
}));

export default useFinanceStore;