import {useState} from 'react';
import {View} from 'react-native';

import {Typography} from '../Typography/Typography';
import {ReorderableList} from './ReorderableList';

type Task = {id: string; title: string};

const initialTasks: Task[] = [
  {id: 'groceries', title: 'Buy groceries'},
  {id: 'dentist', title: 'Call the dentist'},
  {id: 'report', title: 'Send the weekly report'},
  {id: 'plants', title: 'Water the plants'},
];

const keyExtractor = (task: Task): string => task.id;
const getItemLabel = (task: Task): string => task.title;

export default function TaskList() {
  const [tasks, setTasks] = useState(initialTasks);

  return (
    <ReorderableList
      data={tasks}
      getItemLabel={getItemLabel}
      keyExtractor={keyExtractor}
      onReorder={setTasks}
      renderItem={({item, dragHandle}) => (
        <View style={{flexDirection: 'row', alignItems: 'center'}}>
          <Typography.Body2 style={{flex: 1, paddingLeft: 16}}>
            {item.title}
          </Typography.Body2>
          {dragHandle}
        </View>
      )}
    />
  );
}
