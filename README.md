# github_ui - Basit E-Commerce Mikroservis Projesi

Bu repo, basit bir e-ticaret akisini mikroservis mimarisi ile gosteren ornek bir projedir.

## Mimari

- `api-gateway`: Dis dunyaya acik tek giris noktasi
- `users-service`: Kullanici verileri (ornek)
- `products-service`: Urun katalogu + stok
- `orders-service`: Siparis olusturma ve listeleme
- `redis`: Cache ve hizli key-value veri saklama
- `docker-compose.yml`: Tum servisleri birlikte calistirir

## Klasor Yapisi

```text
.
|-- api-gateway/
|-- services/
|   |-- users-service/
|   |-- products-service/
|   `-- orders-service/
|-- docker-compose.yml
`-- README.md
```

## Hizli Baslangic

1. Docker Desktop'i ac.
2. Klasorde terminal ac ve calistir:

```bash
docker compose up --build
```

3. Test et:

- Frontend dashboard: `http://localhost:3000/`

- Gateway health: `GET http://localhost:3000/health`
- Redis ping: `docker compose exec redis redis-cli ping` -> `PONG`
- Tum users: `GET http://localhost:3000/api/users`
- Tek user: `GET http://localhost:3000/api/users/1`
- Tum products: `GET http://localhost:3000/api/products`
- Tek product: `GET http://localhost:3000/api/products/1`
- Kategoriye gore products: `GET http://localhost:3000/api/products?category=accessories`
- Arama ile products: `GET http://localhost:3000/api/products?q=monitor`
- Tum orders: `GET http://localhost:3000/api/orders`
- Duruma gore orders: `GET http://localhost:3000/api/orders?status=created`
- User orders: `GET http://localhost:3000/api/users/1/orders`
- Orders summary: `GET http://localhost:3000/api/orders-summary`

## Frontend (Yeni)

API Gateway artik basit bir web arayuzu de sunar.

- URL: `http://localhost:3000/`
- Frontend tum istekleri ayni origin'den `/api/*` uzerinden gonderir.
- Ekrandan su islemler yapilabilir:
	- Kullanici listeleme ve ekleme
	- Urun listeleme, arama/filtreleme ve ekleme
	- Siparis listeleme ve siparis olusturma
	- Siparis ozeti goruntuleme

## Yeni Ozellikler (v2)

- Request-level izleme: API Gateway her istege `x-request-id` ekler.
- Upstream timeout: Gateway'de servis cagri timeout suresi vardir.
- Urun yonetimi: Yeni urun ekleme ve stok degistirme endpoint'leri eklendi.
- Siparis yasam dongusu: `created`, `paid`, `shipped`, `cancelled` durumlari eklendi.
- Stok rollback/release: Siparis iptalinde stok geri birakilir.
- Ozet endpoint: Toplam siparis, gelir ve durum dagilimi raporlanir.
- Redis entegrasyonu: API Gateway health cevabinda Redis baglanti durumu gorulur.

## Ek Endpoint'ler

- Kullanici olustur: `POST http://localhost:3000/api/users`
- Urun olustur: `POST http://localhost:3000/api/products`
- Stok guncelle: `PATCH http://localhost:3000/api/products/:id/stock`
- Siparis durum guncelle: `PATCH http://localhost:3000/api/orders/:id/status`

## Siparis Olusturma Ornegi

`POST http://localhost:3000/api/orders`

```json
{
	"userId": 1,
	"items": [
		{ "productId": 1, "quantity": 2 },
		{ "productId": 2, "quantity": 1 }
	]
}
```

## Siparis Durum Guncelleme Ornegi

`PATCH http://localhost:3000/api/orders/1/status`

```json
{
	"status": "paid"
}
```

## Stok Guncelleme Ornegi

`PATCH http://localhost:3000/api/products/1/stock`

```json
{
	"delta": 5
}
```

Notlar:
- Siparis olusurken user ve product varligi kontrol edilir.
- Stok yetersizse siparis olusturulmaz.
- Basarili sipariste urun stogu azaltilir.

## Neden Boyle?

- Servisler birbirinden bagimsiz deploy edilebilir.
- Gateway, istemci ile ic servisler arasinda bir katman sunar.
- Her servisin kendi kod tabani, bagimliliklari ve olcekleme stratejisi olabilir.

## Sonraki Adimlar

1. In-memory veri yerine her servise DB ekle (PostgreSQL/MongoDB).
2. Siparis olusturmada dagitik transaction/saga desenini dusun.
3. AuthN/AuthZ icin JWT tabanli kimlik dogrulama ekle.
4. Gozlemlenebilirlik ekle (OpenTelemetry + Prometheus + Grafana).
5. CI/CD pipeline'inda her servisi ayri build/deploy et.
