import CodeMirror from "@uiw/react-codemirror";

import {
  markdown
} from "@codemirror/lang-markdown";

type Props = {

  value: string;

  onChange: (
    value: string
  ) => void;

};

function CodexEditor({
  value,
  onChange,
}: Props) {

  return (

    <CodeMirror

      value={value}

      height="70vh"

      extensions={[
        markdown()
      ]}

      theme="dark"

      onChange={(
        value
      ) => {

        onChange(
          value
        );

      }}

    />

  );

}

export default CodexEditor;