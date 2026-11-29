export interface ObraProps {
  id: string;
  titulo: string;
  autor: string;
}

export class Obra {
  constructor(private readonly props: ObraProps) {
    this.props = { ...props };
  }

  get id(): string {
    return this.props.id;
  }

  get titulo(): string {
    return this.props.titulo;
  }

  get autor(): string {
    return this.props.autor;
  }
}
