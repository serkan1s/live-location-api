# Konum Verisi Alma Süreci

Bu doküman, mobil uygulama üzerinden konum verisi alma ve paylaşma sürecinin nasıl işleyeceğini ve gerekli API servislerini açıklamaktadır.

## 1. Konum Verisi Alma Süreci

### 1.1. Config Get’e Alan Ekleme
İki yeni alan eklenmesi gerekmektedir:
- **unSharedLocationTimeInterval**: Paylaşılmayan durumlar için konum alma sıklığı.
- **SharedLocationTimeInterval**: Paylaşılan durum için konum alma sıklığı.

### 1.2. Mobil Tarafta Yönetim
Konum paylaşıldığında, bitiş tarihi storage'a kaydedilip, bu süreye göre:
- **unSharedLocationTimeInterval** veya
- **SharedLocationTimeInterval**

durumları kontrol edilerek, her zaman aynı GraphQL servisine konum verisi iletilecektir.

### 1.3. Son Konum Bilgisi Gönderimi
Bir kullanıcı birden fazla konum paylaşsa bile, mobil uygulama tarafında her zaman en son bitiş tarihine göre **SharedLocationTimeInterval** sıklığında gönderim yapılacaktır.

### 1.4. Konum Gönderim Tipi
Kullanıcı, konumunu anlık olarak gönderebilir veya canlı olarak paylaşabilir. Bu iki durumu ayırt edebilmek için **type** parametresi kullanılacaktır.

- **Anlık Konum**: Anlık olarak iletilecek ve chat ekranında mini bir şekilde gösterilecektir.
- **Canlı Konum**: Canlı olarak paylaşılacaktır.

### 1.5. Konum Paylaşımı Başlatıldığında
Kullanıcı konum paylaşmayı başlattığında, **chat** tablosunda aşağıdaki verilerle kayıt yapılabilir:
- **id**
- **user_id**
- **finish_date**
- **isActive**
- **type** (anlık, canlı)
- **location**

### 1.6. Konum Görüntüleme
Konuma tıklanıp açıldığında, **get** servisi ile kullanıcının verileri alınır:
- **name**
- **surname**
- **finish_date**
- **isActive**
- **location**
- **updatedAt**

Socket ile:
- **location**
- **updatedAt**
- **isActive**

verileri yenilenecektir.

### 1.7. Konum süresi bitmesi ve iptal
Konum süresi bittiğinde veya iptal edildiğinde isActive false olucak ve konum paylaşım ekranında bittiği gösterilecek


## 2. Express API Servisleri

Aşağıdaki servisler, kullanıcıların konum verilerini yönetmek için kullanılacaktır:

- **`/update-location`**: Kullanıcının mobil taraftan API'ye gönderdiği konum bilgisi.
- **`/share-location`**: X kullanıcısının, Y kullanıcısına konum paylaşma olayını başlatması.
- **`/shared-locations`**: Tüm kullanıcıların diğer kullanıcılara paylaştığı konumları görme.
- **`/shared-user-location/:user_id`**: X kullanıcısının, kendisine konum paylaşan kişileri ve kendisinin hangi kişilere konum paylaştığını görme.
- **`/current-locations`**: Tüm kullanıcıların en son konumlarını görme.

## 3. Socket Servisleri

Socket tarafında şu şekilde bir yapı kullanılacaktır:
- **`/update-location`** servisine istek atıldığında, paylaşılan konum bilgisi JSON dosyasına kaydedilecek ve socket ile dinleyen kullanıcılara yeni konum iletilecektir.

## 4. Veritabanı Yapısı

Veritabanı yapısı aşağıdaki gibi üç farklı modelde konum verilerini saklamak için tasarlanmıştır:

### 4.1. Locations Tablosu (Latitude ve Longitude Ayrı Kaydedilen)

| **Alan**      | **Tür**   |
|---------------|-----------|
| id            | INT       |
| user_id       | INT       |
| latitude      | FLOAT     |
| longitude     | FLOAT     |
| createdAt     | DATETIME  |

### 4.2. Locations Tablosu (Latitude ve Longitude Objeye Birleştirilmiş)

| **Alan**      | **Tür**   |
|---------------|-----------|
| id            | INT       |
| user_id       | INT       |
| location      | JSON      |
| createdAt     | DATETIME  |

### 4.3. Locations Tablosu (Dizi Olarak Kaydedilen Konumlar)

| **Alan**      | **Tür**   |
|---------------|-----------|
| id            | INT       |
| user_id       | INT       |
| location      | JSON[]    |
| createdAt     | DATETIME  |
| updatedAt     | DATETIME  |

**Not**: Kayıt sayısının fazla olmaması için her kullanıcı için tek bir satırda location dizisine kayıt yapılır. Bu diziyi 100 elemanla sınırlayabiliriz; 100'ün üzerinde bir eleman olduğunda en eski konum silinip yeni gelen eklenir.

### 4.4. Shared Locations Tablosu

| **Alan**      | **Tür**   |
|---------------|-----------|
| id            | INT       |
| user_id       | INT       |
| target_id     | INT       |
| finish_date   | DATETIME  |
| isActive      | BOOLEAN   |
| type          | ENUM      |
| location      | JSON      |
| createdAt     | DATETIME  |
| updatedAt     | DATETIME  |

**Tip**: Konum paylaşılan tür (anlık veya canlı) bilgisini içerir.

## 5. API İstek Örnekleri


```json

5.1. `/update-location` - Konum Güncelleme
POST isteği ile kullanıcı konumunu güncelleyebilir.
{
  "user_id": 1,
  "latitude": 40.7128,
  "longitude": -74.0060
}
5.2. /share-location - Konum Paylaşma
POST isteği ile bir kullanıcı, başka bir kullanıcıya konum paylaşabilir.
{
  "user_id": 1,
  "target_id": 2,
  "finish_date": "2024-12-31T23:59:59",
  "type": "canlı",
  "location": {
    "latitude": 40.7128,
    "longitude": -74.0060
  }
}
5.3. /shared-locations - Paylaşılan Konumları Görüntüleme
GET isteği ile tüm kullanıcılar arasında paylaşılan konumlar görülebilir.
[
  {
    "user_id": 1,
    "target_id": 2,
    "location": {"latitude": 40.7128, "longitude": -74.0060},
    "finish_date": "2024-12-31T23:59:59",
    "isActive": true
  }
]

