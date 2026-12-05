<p align="center">
  <img src="./assets/profile-header.svg" alt="Илья Хейчиев — Data Science и машинное обучение" width="100%">
</p>

Учусь на прикладной математике в НИТУ МИСИС. Строю рекомендательные системы, работаю с текстами и табличными данными. В проектах проверяю, что даёт модель по сравнению с простым решением и как её ошибки влияют на пользователя.

## [ML Vault Agent](https://github.com/novaeKH/ml-vault-agent) · локальный RAG для Obsidian

Собрал помощника, который объясняет ML по моим конспектам и помогает решать задачи. Например, в режиме практики он даёт подсказки по шагам. Готовые решения лежат в отдельной коллекции, к которой у этого режима нет доступа.

Для поиска объединил **BM25 и семантический поиск** через Reciprocal Rank Fusion. Индекс в SQLite обновляется при изменении заметок, а Qwen3 генерирует ответы локально через Ollama.

[Как устроен индекс](https://github.com/novaeKH/ml-vault-agent#как-устроен-индекс) · [Оценка поиска по Recall@3 и MRR](https://github.com/novaeKH/ml-vault-agent/blob/main/app/eval_retrieval.py) · [Пример тестовых вопросов](https://github.com/novaeKH/ml-vault-agent/blob/main/docs/retrieval_eval.example.json)

## Избранные проекты

### [KION](https://github.com/novaeKH/kion-recsys) · рекомендации фильмов и сериалов

Собрал кандидатов из нескольких источников, включая ItemKNN и ALS, и обучил CatBoost ранжировать их для каждого зрителя. Проверил рекомендации по просмотрам за следующую неделю у 106 819 пользователей. **MAP@10 вырос на 10,3%** по сравнению с топом популярных фильмов и сериалов за последние 7 дней (0,1456 против 0,1319).

### [Credit Scoring](https://github.com/novaeKH/Credit-scoring) · кредитный риск

Проверил, насколько кредитная история помогает предсказать трудности с платежами. Собрал 226 признаков из семи таблиц Home Credit и отдельно проверил калибровку вероятностей. На отложенной выборке **ROC-AUC CatBoost вырос с 0,7683 до 0,7859** при добавлении истории к данным заявки.

### [Banking77](https://github.com/novaeKH/banking-intent-classifier) · классификация обращений

Сравнил TF-IDF и DistilBERT на 77 темах и подобрал порог, ниже которого запрос уходит оператору. На тесте DistilBERT самостоятельно классифицировал **87,4% обращений с точностью 94,8%**. При том же подходе TF-IDF покрыл 66,0% обращений с точностью 96,0%.

### [StoryWeaver](https://github.com/novaeKH/StoryWeaver) · языковая модель с нуля

Реализовал на PyTorch **Transformer на 126 млн параметров** и обучил его писать короткие рассказы на английском. Обучил собственный BPE-токенизатор, реализовал RoPE, GQA и KV-кэш. Сравнил две версии модели на одинаковых сюжетах и разобрал, где она путает роли персонажей.

## Ещё проекты

- [**Bank Marketing**](https://github.com/novaeKH/bank-marketing-prioritization) — кого выбрать для обзвона при бюджете в 10% базы? На отложенном периоде среди 824 выбранных клиентов оказалось **484 вкладчика** против ожидаемых 254 при случайном выборе.
- [**Hotel Booking**](https://github.com/novaeKH/hotel-cancellation-ml) — прогноз поздних отмен и незаездов. При отборе 10,9% броней логистическая регрессия и CatBoost нашли по 84 случая из 357.
- [**RetailRec**](https://github.com/novaeKH/RetailRec) — сравнение ItemKNN, ALS и популярных товаров на данных интернет-магазина RetailRocket.
- [**DataPath**](https://github.com/novaeKH/DataPath) — интерактивные лаборатории по ML и тренажёры Python и SQL. [Открыть в браузере](https://novaekh.github.io/DataPath/).
- [**Takt**](https://github.com/novaeKH/takt-ai-control-center) — мониторинг запусков AI-систем и расходов на вызовы языковых моделей.

## Инструменты

**Данные** · Python, SQL, PostgreSQL, SQLite, pandas, NumPy, SciPy, Matplotlib  
**Модели и поиск** · scikit-learn, CatBoost, LightGBM, PyTorch, Hugging Face Transformers, BM25  
**Разработка** · Git, Linux, FastAPI, Redis, Docker Compose
