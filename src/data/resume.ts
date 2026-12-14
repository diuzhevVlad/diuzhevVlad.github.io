export type Language = 'ru' | 'en';

export const contact = {
  email: 'vladdiuzhev@gmail.com',
  github: 'https://github.com/diuzhevVlad',
  telegram: 'https://t.me/diuzhev',
  scholar: 'https://scholar.google.com/citations?user=5ekwz3oAAAAJ',
};

export const paper = {
  title:
    'MC-DeTra: Motion-Consistent Joint Object Detection and Socially-Aware Trajectory Forecasting in Bird’s-Eye-View Images',
  authors: 'Vladislav Diuzhev, Dmitry Yudin',
  venue: 'AIST 2026',
  doi: 'https://doi.org/10.1007/978-3-032-41546-2_19',
  preprint: 'https://arxiv.org/abs/2609.11717',
  code: contact.github + '/MC-DeTra',
};

// Each pair contains the Russian and English text for the same entry.
export function resume(lang: Language) {
  const t = (ru: string, en: string) => (lang === 'ru' ? ru : en);
  return {
    name: t('Владислав Дюжев', 'Vladislav Diuzhev'),
    role: 'Robotics & ML Engineer',
    affiliations: ['MIRAI', 'MIPT'],
    bio: t(
      'Разрабатываю системы зрения и управления для роботов — от манипуляторов до беспилотных автомобилей.',
      'I build perception and control systems for robots, from industrial arms to self-driving cars.',
    ),
    stack: ['Python', 'C++', 'PyTorch', 'ROS 1/2'],
    projects: [
      {
        title: t('Очистка лидарных карт', 'LiDAR map cleaning'),
        tag: t('2‑е место на хакатоне · 2025', '2nd place · Hackathon 2025'),
        description: t(
          'На хакатоне «Лидеры цифровой трансформации» мы разработали редактор, который автоматически удаляет следы движущихся машин и других динамических объектов из облака точек.',
          'Passing cars leave traces in LiDAR maps. For the Leaders of Digital Transformation hackathon, we built an editor that automatically removes dynamic objects from point clouds.',
        ),
      },
      {
        title: t('Подключение разъёма роботом xArm 6', 'Connector insertion with an xArm 6'),
        tag: t('Машинное зрение', 'Machine vision'),
        description: t(
          'Разрабатывал программу управления манипулятором UFACTORY xArm 6 для КБ «РАСКАТ». Робот должен был найти разъём с помощью камеры и подключить его без специальных меток.',
          'I worked on the control software for a UFACTORY xArm 6 at RASKAT. The task was to locate and insert a connector using a camera without relying on visual markers.',
        ),
      },
      {
        title: t('Автономный полёт квадрокоптера', 'Autonomous quadcopter flight'),
        tag: t('Планирование и управление', 'Planning and control'),
        description: t(
          'Работал над планировщиком движения и низкоуровневым контроллером для автономного полёта. Программа управления квадрокоптером на базе MAVROS зарегистрирована в 2023 году, № 2023686859.',
          'I worked on motion planning and low-level flight control for autonomous drones. The MAVROS-based quadcopter controller was registered in 2023 under No. 2023686859.',
        ),
      },
    ],
    talks: [
      {
        year: '2025',
        title: t('Лидарная одометрия для 3D-сегментации', 'LiDAR odometry for 3D segmentation'),
        text: t(
          'Уплотнение облака точек методами лидарной одометрии. Лучший устный доклад и 1‑е место в секции ИИ на 67-й Всероссийской научной конференции МФТИ.',
          'I studied how LiDAR odometry can increase point cloud density. Best oral presentation and first place in the AI track at the 67th MIPT Scientific Conference.',
        ),
      },
      {
        year: '2024',
        title: t('Диффузионные модели в робототехнике', 'Diffusion models for robotics'),
        text: t('Доклад на Конгрессе молодых учёных.', 'Talk at the Young Scientists Congress.'),
      },
      {
        year: '2023',
        title: t(
          'Оценка всхожести культур по аэроснимкам',
          'Estimating crop emergence from aerial images',
        ),
        text: t(
          'Доклад и тезисы на Конгрессе молодых учёных.',
          'Talk and abstract at the Young Scientists Congress.',
        ),
      },
    ],
    jobs: [
      {
        dates: t('С февраля 2025', 'From Feb 2025'),
        title: t('МФТИ · Инженер компьютерного зрения', 'MIPT · Computer Vision Engineer'),
        text: t(
          'В лаборатории интеллектуального транспорта строю и обрабатываю семантические лидарные карты для навигации автономного транспорта.',
          'I build and process semantic LiDAR maps for autonomous navigation at the Intelligent Transport Laboratory.',
        ),
      },
      {
        dates: t('Авг 2022 — май 2025', 'Aug 2022 – May 2025'),
        title: t('ИТМО · Инженер-робототехник', 'ITMO University · Robotics Engineer'),
        text: t(
          'Разрабатывал системы управления роботами. Занимался навигацией, планированием движения и применением машинного обучения в робототехнике.',
          'I developed robot control systems and worked on navigation, motion planning and machine learning at the Geometric Methods in Control and Applications Laboratory.',
        ),
      },
      {
        dates: t('Дек 2023 — июн 2024', 'Dec 2023 – Jun 2024'),
        title: t('Бриз · Инженер-разработчик', 'Briz · Robotics Engineer'),
        text: t(
          'Разрабатывал контроллер и планировщик движения для автономного БПЛА.',
          'I developed flight control and motion planning software for autonomous UAVs.',
        ),
      },
      {
        dates: t('Ноя 2022 — янв 2023', 'Nov 2022 – Jan 2023'),
        title: t('Геоскан · Стажёр по компьютерному зрению', 'Geoscan · Computer Vision Intern'),
        text: t(
          'Разрабатывал ПО для оценки урожайности и поиска проблемных участков на аэроснимках полей.',
          'I developed software to estimate crop yields and identify problem areas in aerial imagery.',
        ),
      },
    ],
    education: [
      {
        dates: '2025 – 2027',
        title: t('МФТИ · Магистратура', 'MIPT · MSc'),
        text: t(
          'Методы и технологии искусственного интеллекта',
          'Methods and Technologies of Artificial Intelligence',
        ),
      },
      {
        dates: '2021 – 2025',
        title: t('ИТМО · Бакалавриат', 'ITMO University · BSc'),
        text: t('Робототехника и искусственный интеллект', 'Robotics and Artificial Intelligence'),
      },
    ],
    languages: t(
      'Русский — родной, английский — продвинутый, немецкий — средний',
      'Native Russian, advanced English, intermediate German',
    ),
  };
}
