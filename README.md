<p align="center">
  <img src="./assets/profile-header.svg" alt="Илья Хейчиев — Data Science и машинное обучение" width="100%">
</p>

<p align="center">
  <a href="https://novaekh.github.io/novaeKH/"><img src="./assets/launch-lab.svg" width="29%" alt="Лаборатория — ML и мини-игры"></a>
  <a href="https://novaekh.github.io/novaeKH/neon/"><img src="./assets/launch-game.svg" width="38%" alt="Neon Relay — Играть"></a>
  <a href="https://novaekh.github.io/DataPath/"><img src="./assets/launch-learn.svg" width="29%" alt="DataPath — Начать обучение"></a>
</p>

<p align="center">
  <a href="mailto:kheichiev.ia@gmail.com"><b>kheichiev.ia@gmail.com</b></a> &nbsp; · &nbsp; <a href="https://t.me/pxv251"><b>Telegram @pxv251</b></a>
</p>

Учусь на прикладной математике в НИТУ МИСИС. Занимаюсь рекомендательными системами, NLP и моделями для табличных данных. Люблю разбирать, за счёт чего модель выигрывает у простого решения и в каких случаях ей нельзя доверять.

## Избранные проекты

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="https://github.com/novaeKH/ml-vault-agent"><img src="./assets/project-vault.svg" width="100%" alt="ML Vault Agent · RAG и поиск"></a>
      <p>Локальный помощник по конспектам в Obsidian. Объединил BM25 и поиск по эмбеддингам, подключил Qwen3 через Ollama.</p>
      <p><b>Режим практики.</b> Агент даёт пошаговые подсказки, но не видит готовых решений. Для проверки поиска реализовал расчёт Recall@3 и MRR.</p>
      <a href="https://github.com/novaeKH/ml-vault-agent/blob/main/app/index.py">Код поиска</a> &nbsp;·&nbsp; <a href="https://github.com/novaeKH/ml-vault-agent/blob/main/app/eval_retrieval.py">Оценка поиска</a>
    </td>
    <td width="50%" valign="top">
      <a href="https://github.com/novaeKH/kion-recsys"><img src="./assets/project-kion.svg" width="100%" alt="KION · рекомендательные системы"></a>
      <p>Построил систему рекомендаций фильмов и сериалов. Объединил подборки ItemKNN, ALS и других моделей, а затем обучил CatBoost выбирать десятку для каждого зрителя.</p>
      <p><b>+9,0–10,3% к MAP@10</b> по сравнению с рекомендациями по популярности. Прирост сохранился на всех трёх тестовых неделях.</p>
      <a href="https://github.com/novaeKH/kion-recsys">Репозиторий</a> &nbsp;·&nbsp; <a href="https://github.com/novaeKH/kion-recsys/blob/main/notebooks/08_robustness.ipynb">Эксперименты</a>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="https://github.com/novaeKH/Credit-scoring"><img src="./assets/project-credit.svg" width="100%" alt="Credit Scoring · табличное ML"></a>
      <p>Оценил риск просрочки по данным Home Credit. Собрал 226 признаков из семи таблиц и проверил, насколько прогнозы совпадают с реальной частотой просрочек.</p>
      <p><b>ROC-AUC вырос с 0,7683 до 0,7859</b>, когда к данным заявки добавил кредитную историю. В тестовой выборке — 61 503 клиента.</p>
      <a href="https://github.com/novaeKH/Credit-scoring">Репозиторий</a> &nbsp;·&nbsp; <a href="https://github.com/novaeKH/Credit-scoring/blob/main/src/credit_scoring/experiment.py">Код эксперимента</a>
    </td>
    <td width="50%" valign="top">
      <a href="https://github.com/novaeKH/banking-intent-classifier"><img src="./assets/project-nlp.svg" width="100%" alt="Banking77 · NLP"></a>
      <p>Обучил DistilBERT различать 77 тем банковских обращений. Подобрал порог уверенности, чтобы сложные запросы уходили оператору.</p>
      <p><b>87,4% обращений при точности 94,8%</b> — результат DistilBERT на тесте. Для сравнения, логистическая регрессия с TF-IDF обработала 66% при точности 96%.</p>
      <a href="https://github.com/novaeKH/banking-intent-classifier">Репозиторий</a> &nbsp;·&nbsp; <a href="https://github.com/novaeKH/banking-intent-classifier/blob/main/reports/evaluation/error_review.csv">Разбор 60 ошибок</a>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="https://github.com/novaeKH/StoryWeaver"><img src="./assets/project-story.svg" width="100%" alt="StoryWeaver · глубокое обучение"></a>
      <p>Написал на PyTorch и обучил с нуля Transformer для детских рассказов на английском. Пользователь задаёт сюжет и слова, которые нужно включить в текст.</p>
      <p><b>126 млн параметров.</b> Сравнил две версии на одинаковых заданиях и проверил, как модель удерживает сюжет и роли героев.</p>
      <a href="https://github.com/novaeKH/StoryWeaver/blob/main/scripts/train.py">Код обучения</a> &nbsp;·&nbsp; <a href="https://github.com/novaeKH/StoryWeaver/blob/main/assets/storyweaver_ui.png">Пример рассказа</a>
    </td>
    <td width="50%" valign="top">
      <a href="https://github.com/novaeKH/bank-marketing-prioritization"><img src="./assets/project-marketing.svg" width="100%" alt="Bank Marketing · бизнес-аналитика"></a>
      <p>Кому позвонить, если банк может связаться только с 10% клиентов? Обучил логистическую регрессию на данных, доступных до звонка.</p>
      <p><b>484 из 824</b> выбранных клиентов открыли вклад в тестовом периоде. При случайном выборе ожидалось около 254.</p>
      <a href="https://github.com/novaeKH/bank-marketing-prioritization">Репозиторий</a> &nbsp;·&nbsp; <a href="https://github.com/novaeKH/bank-marketing-prioritization/blob/main/notebooks/01_bank_marketing_prioritization.ipynb">Ноутбук</a>
    </td>
  </tr>
</table>

## Интерактивная лаборатория

[![Interactive Lab — запустить эксперименты](./assets/lab.svg)](https://novaekh.github.io/novaeKH/)

| Эксперимент | Что попробовать |
| :--- | :--- |
| [**K-Means**](https://novaekh.github.io/novaeKH/#kmeans) | Добавьте выброс и посмотрите, как сдвинутся центры кластеров. |
| [**Классификация**](https://novaekh.github.io/novaeKH/#classifier) | Нарисуйте два класса и обучите логистическую регрессию. |
| [**Градиентный спуск**](https://novaekh.github.io/novaeKH/#descent) | Увеличьте шаг до 0,3 и проследите, куда уйдёт траектория. |
| [**Судоку**](https://novaekh.github.io/novaeKH/#sudoku) | Решите головоломку или пройдите её по шагам вместе с алгоритмом поиска с возвратом. |
| [**Угадай корреляцию**](https://novaekh.github.io/novaeKH/#correlation) | Оцените коэффициент Пирсона по облаку точек. Пять раундов, максимум 500 очков. |
| [**Пары**](https://novaekh.github.io/novaeKH/#pairs) | Найдите восемь пар математических символов за минимум ходов. |
| [**2048**](https://novaekh.github.io/novaeKH/#2048) | Объединяйте плитки стрелками или свайпами и соберите 2048. |

[![Neon Relay — играть в платформер](./assets/neon-relay.svg)](https://novaekh.github.io/novaeKH/neon/)

[**Neon Relay**](https://novaekh.github.io/novaeKH/neon/) · Помогите коту-курьеру доставить сигнал через 15 районов ночного города. В 64 комнатах нужно запускать маяки, спасать котят, обгонять прилив и побеждать стражей. Пробел — двойной прыжок, Shift — рывок, S — спуск, X — огонь. Прогресс сохраняется в браузере.

### Задача дня

<!-- daily -->
**Скрининг** · Из 139 объектов модель пометила 27 как положительные. Из них 13 действительно положительные. Ещё 12 положительных объектов модель пропустила. Чему равна полнота?

<details>
<summary>Показать решение</summary>

Recall = 13 / (13 + 12) = **52,0%**. В знаменатель входят все настоящие положительные объекты.

</details>
<!-- enddaily -->

## Учебная платформа

[![DataPath — открыть тренажёры Python, SQL и ML](./assets/datapath.svg)](https://novaekh.github.io/DataPath/)

[Открыть DataPath](https://novaekh.github.io/DataPath/) · [Исходный код](https://github.com/novaeKH/DataPath)

100 уроков по Data Science, тренажёры Python и SQL, интерактивные объяснения и лабораторные работы по машинному обучению. Можно заниматься без регистрации.

## Инструменты и методы

| Направление | С чем работаю |
| :--- | :--- |
| **Анализ данных** | Python, SQL, PostgreSQL, pandas, NumPy, SciPy, Matplotlib |
| **Моделирование** | scikit-learn, CatBoost, LightGBM, PyTorch, Hugging Face Transformers |
| **Оценка качества** | Временные и групповые разбиения, кросс-валидация, калибровка, подбор порогов, анализ ошибок |
| **Разработка** | Git, Linux, FastAPI, SQLite, Redis, Docker Compose |

## Другие работы

- [**Hotel Booking**](https://github.com/novaeKH/hotel-cancellation-ml) — прогноз поздних отмен и незаездов. При одинаковом лимите проверок логистическая регрессия нашла столько же случаев, сколько CatBoost.
- [**RetailRec**](https://github.com/novaeKH/RetailRec) — рекомендации товаров по просмотрам, корзинам и покупкам. На последних 14 днях данных RetailRocket лучшей моделью оказалась ItemKNN.
- [**Takt**](https://github.com/novaeKH/takt-ai-control-center) — мониторинг запусков ИИ-сервисов и учёт расходов на обращения к языковым моделям.

## Активность на GitHub

![Анимация календаря вкладов за год](./assets/calendar.svg)
