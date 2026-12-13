export class ByteField {
  constructor(data, offset) {
    this.data = data;
    this.offset = offset;
  }

  get value() {
    return this.data.readByte(this.offset);
  }

  set value(value) {
    this.data.writeByte(this.offset, value);
  }
}
export class WordField extends ByteField {
  low = new ByteField(this.data, this.offset);
  high = new ByteField(this.data, this.offset + 1);
  get value() {
    return this.data.readWord(this.offset);
  }

  set value(value) {
    this.data.writeWord(this.offset, value);
  }
}
export class ByteArrayField extends ByteField {
  get(index) {
    return this.data.readByte(this.offset + index);
  }

  set(index, value) {
    this.data.writeByte(this.offset + index, value);
  }
}
