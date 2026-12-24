// Konfigurasi Cloudflare Workers untuk Qiraati Cabang Sidoarjo (pratinjau *.workers.dev).
// Setelah domain qiraatisidoarjo.com dibeli, tambahkan properti:
// domains: ['qiraatisidoarjo.com', 'www.qiraatisidoarjo.com']
export default {
	worker: {
		name: 'qiraati-sidoarjo',
		compatibilityDate: '2026-12-24',
		workersDev: true
	}
};
